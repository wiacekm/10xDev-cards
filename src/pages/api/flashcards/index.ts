/**
 * POST /api/flashcards
 *
 * Creates a new flashcard manually with user-provided content.
 * Supports optional tag and deck associations.
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @returns 201 - Created with CreateFlashcardResponseDTO
 * @returns 400 - Invalid request body (Zod validation errors or invalid JSON)
 * @returns 422 - Business validation failed (invalid tag/deck IDs)
 * @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { CreateFlashcardSchema } from "@/lib/validation/flashcard.validation";
import { createFlashcard } from "@/lib/services/flashcard.service";
import { TagsNotFoundError, DecksNotFoundError, TransactionError } from "@/lib/errors";
import type { ErrorResponse } from "@/types";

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
): ErrorResponse {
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
    headers: {
      "Content-Type": "application/json",
    },
  });
}

// ============================================================================
// API ROUTE HANDLER
// ============================================================================

export const prerender = false;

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
