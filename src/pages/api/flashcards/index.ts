/**
 * API Routes for /api/flashcards
 *
 * GET /api/flashcards
 *   Lists flashcards with pagination, filtering, searching, and sorting.
 *   Supports filtering by tags, deck, state, archived status.
 *   NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 *   @returns 200 - PaginatedResponse<FlashcardListItemDTO>
 *   @returns 400 - Invalid query parameters (Zod validation errors)
 *   @returns 500 - Internal server error
 *
 * POST /api/flashcards
 *   Creates a new flashcard manually with user-provided content.
 *   Supports optional tag and deck associations.
 *   NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 *   @returns 201 - Created with CreateFlashcardResponseDTO
 *   @returns 400 - Invalid request body (Zod validation errors or invalid JSON)
 *   @returns 422 - Business validation failed (invalid tag/deck IDs)
 *   @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { CreateFlashcardSchema, GetFlashcardsQuerySchema } from "@/lib/validation/flashcard.validation";
import { createFlashcard, listFlashcards } from "@/lib/services/flashcard.service";
import type { SortField, SortDirection } from "@/lib/validation/flashcard.validation";
import {
  TagsNotFoundError,
  DecksNotFoundError,
  TransactionError,
  createErrorResponse,
  jsonResponse,
} from "@/lib/errors";

// ============================================================================
// API ROUTE HANDLERS
// ============================================================================

export const prerender = false;

// ============================================================================
// GET /api/flashcards - List flashcards with pagination and filters
// ============================================================================

export const GET: APIRoute = async (context) => {
  try {
    // Get supabase client from context.locals
    const supabase = context.locals.supabase;

    // ========================================================================
    // Step 1: Get User ID
    // ========================================================================
    // NOTE: Using DEFAULT_USER_ID until authentication is fully implemented
    const userId = DEFAULT_USER_ID;

    // ========================================================================
    // Step 2: Parse Query Parameters
    // ========================================================================
    const url = new URL(context.request.url);
    const rawParams: Record<string, string> = {};

    // Extract only non-empty parameters
    url.searchParams.forEach((value, key) => {
      if (value !== "") {
        rawParams[key] = value;
      }
    });

    // ========================================================================
    // Step 3: Validate Query Parameters with Zod
    // ========================================================================
    const parseResult = GetFlashcardsQuerySchema.safeParse(rawParams);

    if (!parseResult.success) {
      // Format Zod errors to match API error format
      const details: Record<string, string> = {};
      for (const error of parseResult.error.errors) {
        const path = error.path.join(".");
        details[path] = error.message;
      }

      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid query parameters", details),
        400
      );
    }

    const validatedParams = parseResult.data;

    // ========================================================================
    // Step 4: Parse Sort Parameter
    // ========================================================================
    const [sortField, sortDirection] = validatedParams.sort.split(":") as [SortField, SortDirection];

    // ========================================================================
    // Step 5: Build Filters Object for Service
    // ========================================================================
    const filters = {
      userId,
      page: validatedParams.page,
      limit: validatedParams.limit,
      archived: validatedParams.archived,
      searchQuery: validatedParams.q,
      tagIds: validatedParams.tags,
      deckId: validatedParams.deck_id,
      state: validatedParams.state,
      sortField,
      sortDirection,
    };

    // ========================================================================
    // Step 6: Call Service to List Flashcards
    // ========================================================================
    const result = await listFlashcards(supabase, filters);

    // ========================================================================
    // Step 7: Return Success Response (200 OK)
    // ========================================================================
    return jsonResponse(result, 200);
  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      const details: Record<string, string> = {};
      for (const err of error.errors) {
        details[err.path.join(".")] = err.message;
      }

      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid query parameters", details),
        400
      );
    }

    // Log and return unexpected errors
    console.error("[GET /api/flashcards] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"),
      500
    );
  }
};

// ============================================================================
// POST /api/flashcards - Create a new flashcard
// ============================================================================

export const POST: APIRoute = async (context) => {
  try {
    // Get supabase client from context.locals
    const supabase = context.locals.supabase;

    // ========================================================================
    // Step 1: Get User ID
    // ========================================================================
    // NOTE: Using DEFAULT_USER_ID until authentication is fully implemented
    const userId = DEFAULT_USER_ID;

    // ========================================================================
    // Step 2: Parse Request Body
    // ========================================================================
    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid JSON in request body"),
        400
      );
    }

    // ========================================================================
    // Step 3: Validate Request Body with Zod
    // ========================================================================
    const parseResult = CreateFlashcardSchema.safeParse(body);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid request body", {
          validation_errors: parseResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    const command = parseResult.data;

    // ========================================================================
    // Step 4: Create Flashcard via Service
    // ========================================================================
    const result = await createFlashcard(supabase, userId, command);

    // ========================================================================
    // Step 5: Return Success Response (201 Created)
    // ========================================================================
    return jsonResponse(result, 201);
  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle invalid tag IDs (422 Unprocessable Entity)
    if (error instanceof TagsNotFoundError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Validation failed", {
          tag_ids: "One or more tag IDs do not exist or are inactive",
          invalid_ids: error.invalidTagIds,
        }),
        422
      );
    }

    // Handle invalid deck IDs (422 Unprocessable Entity)
    if (error instanceof DecksNotFoundError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Validation failed", {
          deck_ids: "One or more deck IDs do not exist or do not belong to you",
          invalid_ids: error.invalidDeckIds,
        }),
        422
      );
    }

    // Handle transaction/database errors
    if (error instanceof TransactionError) {
      console.error("[POST /api/flashcards] Transaction error:", {
        error: error.message,
        originalError: error.originalError,
        timestamp: new Date().toISOString(),
      });

      return jsonResponse(
        createErrorResponse("INTERNAL_SERVER_ERROR", "An unexpected error occurred. Please try again later."),
        500
      );
    }

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid request body", {
          validation_errors: error.flatten().fieldErrors,
        }),
        400
      );
    }

    // Log and return unexpected errors
    console.error("[POST /api/flashcards] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse("INTERNAL_SERVER_ERROR", "An unexpected error occurred. Please try again later."),
      500
    );
  }
};
