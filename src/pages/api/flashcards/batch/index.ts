/**
 * POST /api/flashcards/batch
 *
 * Batch creation endpoint for saving multiple AI-generated flashcards.
 * Supports saving cards with tags, decks, and source metadata for anti-hallucination validation.
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @returns 201 - Created with SaveBatchResponseDTO
 * @returns 400 - Invalid input (Zod validation errors)
 * @returns 404 - Batch, tags, or decks not found
 * @returns 422 - Source validation failed (anti-hallucination)
 * @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { BatchFlashcardService } from "@/lib/services/batch-flashcard.service";
import { BatchNotFoundError, TagsNotFoundError, DecksNotFoundError, SourceValidationError } from "@/lib/errors";

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

/**
 * Schema for source metadata - used for anti-hallucination validation.
 * Contains the excerpt from original text and its position.
 */
const SourceMetadataSchema = z.object({
  excerpt: z.string().min(1, "Excerpt cannot be empty"),
  offsets: z
    .object({
      start: z.number().int().min(0, "Start offset must be non-negative"),
      end: z.number().int().positive("End offset must be positive"),
    })
    .refine((data) => data.end > data.start, {
      message: "End offset must be greater than start offset",
    }),
});

/**
 * Schema for a single card in the batch.
 * Validates front/back content, tag/deck associations, and source metadata.
 */
const BatchCardDataSchema = z.object({
  front: z.string().min(1, "Front text is required").max(10000, "Front text too long (max 10000 characters)"),
  back: z.string().min(1, "Back text is required").max(10000, "Back text too long (max 10000 characters)"),
  tag_ids: z
    .array(z.string().uuid("Invalid tag ID format"))
    .min(1, "At least one tag is required")
    .max(20, "Maximum 20 tags per card"),
  deck_ids: z.array(z.string().uuid("Invalid deck ID format")).max(10, "Maximum 10 decks per card").optional(),
  source_metadata: SourceMetadataSchema,
});

/**
 * Schema for the complete batch save command.
 * Validates batch_id and array of cards with size constraints.
 */
const SaveBatchCommandSchema = z.object({
  batch_id: z.string().uuid("Invalid batch_id format"),
  cards: z.array(BatchCardDataSchema).min(1, "At least one card is required").max(100, "Maximum 100 cards per batch"),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a standardized error response object.
 */
function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, unknown>
): { error: { code: string; message: string; details?: Record<string, unknown> }; timestamp: string } {
  return {
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Creates a JSON response with proper headers.
 */
function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// ============================================================================
// API ROUTE HANDLER
// ============================================================================

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    // Get supabase client from locals
    const supabase = locals.supabase;

    // NOTE: Using DEFAULT_USER_ID until authentication is implemented
    const userId = DEFAULT_USER_ID;

    // 1. Parse and validate request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(createErrorResponse("INVALID_INPUT", "Invalid JSON in request body"), 400);
    }

    const validatedData = SaveBatchCommandSchema.parse(body);

    // 2. Execute business logic via service
    const service = new BatchFlashcardService(supabase);
    const result = await service.saveBatch(userId, validatedData);

    // 3. Return success response
    return jsonResponse(result, 201);
  } catch (error) {
    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("INVALID_INPUT", "Invalid request body", {
          validation_errors: error.errors.map((err) => ({
            field: err.path.join("."),
            message: err.message,
          })),
        }),
        400
      );
    }

    // Handle batch not found
    if (error instanceof BatchNotFoundError) {
      return jsonResponse(createErrorResponse("BATCH_NOT_FOUND", error.message), 404);
    }

    // Handle invalid tags
    if (error instanceof TagsNotFoundError) {
      return jsonResponse(
        createErrorResponse("TAGS_NOT_FOUND", error.message, {
          invalid_tag_ids: error.invalidTagIds,
        }),
        404
      );
    }

    // Handle invalid decks
    if (error instanceof DecksNotFoundError) {
      return jsonResponse(
        createErrorResponse("DECKS_NOT_FOUND", error.message, {
          invalid_deck_ids: error.invalidDeckIds,
        }),
        404
      );
    }

    // Handle source validation failures
    if (error instanceof SourceValidationError) {
      return jsonResponse(createErrorResponse("SOURCE_VALIDATION_FAILED", error.message, error.details), 422);
    }

    // Handle unexpected errors
    // eslint-disable-next-line no-console
    console.error("Unexpected error in POST /api/flashcards/batch:", error);
    return jsonResponse(
      createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred while saving flashcards"),
      500
    );
  }
};
