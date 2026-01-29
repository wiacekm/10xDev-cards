/**
 * POST /api/flashcards/generate
 *
 * AI-powered flashcard generation endpoint.
 * Generates flashcard previews from user-provided text using OpenRouter.ai.
 *
 * Features:
 * - Authentication required
 * - Rate-limited by daily token and generation quotas
 * - Returns preview data only (does NOT persist to database)
 * - Includes source excerpts for anti-hallucination validation
 * - Tracks usage in user_daily_usage table
 * - Returns remaining quota information
 *
 * @see GenerateFlashcardsCommand for request body structure
 * @see GenerateFlashcardsResponseDTO for response structure
 */

import type { APIContext } from "astro";
import { ZodError } from "zod";
import type { GenerateFlashcardsResponseDTO, TagReference } from "@/types";
import { GenerateFlashcardsSchema } from "@/lib/validation/flashcard.validation";
import {
  createErrorResponse,
  jsonResponse,
  createRateLimitErrorResponse,
  createServiceUnavailableResponse,
  AIServiceError,
  AIServiceTimeoutError,
} from "@/lib/errors";
import { checkUserLimits, incrementUsage, getRemainingQuota } from "@/lib/services/usage-tracking.service";
import { generateFlashcards } from "@/lib/services/ai-generation.service";

// Disable prerendering for this dynamic API endpoint
export const prerender = false;

/**
 * POST /api/flashcards/generate
 *
 * Generates flashcard previews from input text using AI.
 *
 * @param context - Astro API context with request, locals (supabase)
 * @returns Response with generated cards and quota info, or error response
 */
export async function POST(context: APIContext): Promise<Response> {
  const supabase = context.locals.supabase;

  // ========================================================================
  // Step 1: Authentication - Extract user from session
  // ========================================================================
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
  }

  const userId = user.id;

  // ========================================================================
  // Step 2: Parse and validate request body
  // ========================================================================
  let body: unknown;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse(createErrorResponse("INVALID_REQUEST", "Invalid JSON in request body"), 400);
  }

  let validated;
  try {
    validated = GenerateFlashcardsSchema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      const details: Record<string, string> = {};
      for (const issue of error.errors) {
        const path = issue.path.join(".");
        details[path] = issue.message;
      }
      return jsonResponse(createErrorResponse("INVALID_REQUEST", "Invalid request parameters", details), 400);
    }
    return jsonResponse(createErrorResponse("INVALID_REQUEST", "Request validation failed"), 400);
  }

  const { input_text, language, count, available_tag_ids } = validated;

  // ========================================================================
  // Step 3: Check user daily limits
  // ========================================================================
  const limits = await checkUserLimits(userId, supabase);

  if (!limits.withinLimits) {
    return jsonResponse(
      createRateLimitErrorResponse(limits.resetAt, {
        tokens: limits.tokensUsed,
        generations: limits.generationsUsed,
      }),
      429
    );
  }

  // ========================================================================
  // Step 4: Validate tag IDs exist and are active
  // ========================================================================
  let availableTags: TagReference[] = [];

  if (available_tag_ids.length > 0) {
    const { data: tags, error: tagsError } = await supabase
      .from("tags")
      .select("id, name, is_active")
      .in("id", available_tag_ids);

    if (tagsError) {
      console.error("[POST /api/flashcards/generate] Tag query error:", {
        error: tagsError.message,
        userId,
        timestamp: new Date().toISOString(),
      });
      return jsonResponse(createErrorResponse("INTERNAL_ERROR", "Failed to validate tags"), 500);
    }

    // Check if all tags were found and are active
    const validTags = tags?.filter((t) => t.is_active) ?? [];
    const validTagIds = validTags.map((t) => t.id);
    const invalidTagIds = available_tag_ids.filter((id) => !validTagIds.includes(id));

    if (invalidTagIds.length > 0) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Some tags not found or inactive", {
          invalid_tag_ids: invalidTagIds,
        }),
        422
      );
    }

    availableTags = validTags.map((t) => ({ id: t.id, name: t.name }));
  }

  // ========================================================================
  // Step 5: Generate batch_id
  // ========================================================================
  const batchId = crypto.randomUUID();

  // ========================================================================
  // Step 6: Call AI generation service
  // ========================================================================
  let generationResult;
  try {
    generationResult = await generateFlashcards({
      inputText: input_text,
      language,
      count,
      availableTags,
    });
  } catch (error) {
    // Log the error (without sensitive data)
    console.error("[POST /api/flashcards/generate] AI generation error:", {
      errorType: error instanceof Error ? error.name : "Unknown",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      userId,
      textLength: input_text.length,
      count,
      timestamp: new Date().toISOString(),
    });

    if (error instanceof AIServiceTimeoutError) {
      return jsonResponse(createServiceUnavailableResponse("AI service request timed out. Please try again."), 503);
    }

    if (error instanceof AIServiceError) {
      return jsonResponse(createServiceUnavailableResponse(error.message), 503);
    }

    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "Failed to generate flashcards"), 500);
  }

  const { cards, tokensUsed } = generationResult;

  // ========================================================================
  // Step 7: Update usage tracking
  // ========================================================================
  const incrementResult = await incrementUsage(userId, tokensUsed, supabase);

  if (!incrementResult.success) {
    // Log but don't fail the request - the generation was successful
    console.error("[POST /api/flashcards/generate] Usage tracking failed:", {
      userId,
      tokensUsed,
      timestamp: new Date().toISOString(),
    });
  }

  // ========================================================================
  // Step 8: Get remaining quota
  // ========================================================================
  const remainingQuota = await getRemainingQuota(userId, supabase);

  // ========================================================================
  // Step 9: Build and return response
  // ========================================================================
  const response: GenerateFlashcardsResponseDTO = {
    batch_id: batchId,
    cards,
    tokens_used: tokensUsed,
    remaining_quota: remainingQuota,
  };

  // Log successful generation (without sensitive data)
  console.info("[POST /api/flashcards/generate] Generation successful:", {
    userId,
    batchId,
    cardsGenerated: cards.length,
    tokensUsed,
    remainingTokens: remainingQuota.tokens,
    remainingGenerations: remainingQuota.generations,
    timestamp: new Date().toISOString(),
  });

  return jsonResponse(response, 200);
}
