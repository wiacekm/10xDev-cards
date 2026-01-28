/**
 * GET /api/flashcards/:id
 *
 * Retrieves a single flashcard by its unique identifier with complete details
 * including FSRS learning state, associated tags and decks, source metadata,
 * and backup status.
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @param id - UUID v4 identifier of the flashcard (path parameter)
 *
 * @returns 200 OK - FlashcardDetailDTO with complete flashcard details
 * @returns 400 Bad Request - Invalid UUID format
 * @returns 404 Not Found - Flashcard not found or not owned by user
 * @returns 500 Internal Server Error - Unexpected error occurred
 */

import type { APIRoute } from 'astro';
import { z } from 'zod';
import { DEFAULT_USER_ID } from '@/db/supabase.client';
import { getFlashcardById } from '@/lib/services/flashcard.service';
import { GetFlashcardParamsSchema } from '@/lib/validation/flashcard.validation';
import { FlashcardNotFoundError } from '@/lib/errors';
import type { ErrorResponse } from '@/types';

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
    // Step 2: Validate Path Parameters
    // ========================================================================
    const flashcardId = context.params.id;

    const parseResult = GetFlashcardParamsSchema.safeParse({ id: flashcardId });

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid flashcard ID format", {
          validation_errors: parseResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    // ========================================================================
    // Step 3: Retrieve Flashcard via Service
    // ========================================================================
    const flashcard = await getFlashcardById(
      supabase,
      userId,
      parseResult.data.id
    );

    // ========================================================================
    // Step 4: Return Success Response (200 OK)
    // ========================================================================
    return jsonResponse(flashcard, 200);

  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle flashcard not found (404 Not Found)
    if (error instanceof FlashcardNotFoundError) {
      return jsonResponse(
        createErrorResponse(
          "FLASHCARD_NOT_FOUND",
          "Flashcard not found or you do not have permission to access it"
        ),
        404
      );
    }

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request", {
          validation_errors: error.flatten().fieldErrors,
        }),
        400
      );
    }

    // Log and return unexpected errors
    console.error("[GET /api/flashcards/:id] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse(
        "INTERNAL_SERVER_ERROR",
        "An unexpected error occurred. Please try again later."
      ),
      500
    );
  }
};
