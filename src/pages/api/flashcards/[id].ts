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

/**
 * PUT /api/flashcards/:id
 *
 * Updates an existing flashcard. Users can modify the front text (question),
 * back text (answer), and/or associated tags. When front or back fields are
 * updated, the system automatically creates a backup (via database trigger).
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @param id - UUID v4 identifier of the flashcard (path parameter)
 * @body front - Optional updated question text (1-5000 chars, Markdown)
 * @body back - Optional updated answer text (1-5000 chars, Markdown)
 * @body tag_ids - Optional array of tag UUIDs (replaces existing tags)
 *
 * At least one field must be provided.
 *
 * @returns 200 OK - FlashcardDetailDTO with updated flashcard details
 * @returns 400 Bad Request - Invalid request body or ID format
 * @returns 404 Not Found - Flashcard not found or not owned by user
 * @returns 422 Unprocessable Entity - Validation failed (content too long, invalid tags, HTML in content)
 * @returns 500 Internal Server Error - Unexpected error occurred
 */

/**
 * DELETE /api/flashcards/:id
 *
 * Soft deletes a flashcard by setting is_archived to true.
 * The flashcard data is preserved for potential recovery.
 * Also removes the flashcard from all deck associations.
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @param id - UUID v4 identifier of the flashcard (path parameter)
 *
 * @returns 200 OK - Success response with message
 * @returns 400 Bad Request - Invalid UUID format
 * @returns 404 Not Found - Flashcard not found or not owned by user
 * @returns 500 Internal Server Error - Unexpected error occurred
 */

import type { APIRoute } from 'astro';
import { z } from 'zod';
import { DEFAULT_USER_ID } from '@/db/supabase.client';
import { getFlashcardById, updateFlashcard, deleteFlashcard } from '@/lib/services/flashcard.service';
import { GetFlashcardParamsSchema, UpdateFlashcardSchema } from '@/lib/validation/flashcard.validation';
import { FlashcardNotFoundError, TagsNotFoundError, TransactionError } from '@/lib/errors';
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

// ============================================================================
// PUT HANDLER - Update Flashcard
// ============================================================================

export const PUT: APIRoute = async (context) => {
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

    const paramsResult = GetFlashcardParamsSchema.safeParse({ id: flashcardId });

    if (!paramsResult.success) {
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid flashcard ID format", {
          validation_errors: paramsResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    // ========================================================================
    // Step 3: Parse and Validate Request Body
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

    const bodyResult = UpdateFlashcardSchema.safeParse(body);

    if (!bodyResult.success) {
      // Determine if this is a validation error (422) or bad request (400)
      const errors = bodyResult.error.flatten();
      const hasFieldErrors = Object.keys(errors.fieldErrors).length > 0;
      const isContentTooLong = bodyResult.error.issues.some(
        (issue) => issue.code === "too_big"
      );
      const hasHtmlError = bodyResult.error.issues.some(
        (issue) => issue.message.includes("HTML tags are not allowed")
      );

      // Return 422 for validation errors (content too long, HTML tags)
      if (isContentTooLong || hasHtmlError) {
        return jsonResponse(
          createErrorResponse("VALIDATION_ERROR", "Validation failed", {
            validation_errors: hasFieldErrors
              ? errors.fieldErrors
              : errors.formErrors,
          }),
          422
        );
      }

      // Return 400 for bad request format
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid request body", {
          validation_errors: hasFieldErrors
            ? errors.fieldErrors
            : errors.formErrors,
        }),
        400
      );
    }

    // ========================================================================
    // Step 4: Update Flashcard via Service
    // ========================================================================
    const updatedFlashcard = await updateFlashcard(
      supabase,
      userId,
      paramsResult.data.id,
      bodyResult.data
    );

    // ========================================================================
    // Step 5: Return Success Response (200 OK)
    // ========================================================================
    return jsonResponse(updatedFlashcard, 200);

  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle flashcard not found (404 Not Found)
    if (error instanceof FlashcardNotFoundError) {
      return jsonResponse(
        createErrorResponse(
          "NOT_FOUND",
          "Flashcard not found"
        ),
        404
      );
    }

    // Handle invalid tags (422 Unprocessable Entity)
    if (error instanceof TagsNotFoundError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid tag IDs", {
          invalid_tag_ids: error.invalidTagIds,
        }),
        422
      );
    }

    // Handle transaction errors (500 Internal Server Error)
    if (error instanceof TransactionError) {
      console.error("[PUT /api/flashcards/:id] Transaction error:", {
        error: error.message,
        originalError: error.originalError,
        timestamp: new Date().toISOString(),
      });

      return jsonResponse(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Failed to update flashcard"
        ),
        500
      );
    }

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request", {
          validation_errors: error.flatten().fieldErrors,
        }),
        422
      );
    }

    // Log and return unexpected errors
    console.error("[PUT /api/flashcards/:id] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse(
        "INTERNAL_ERROR",
        "An unexpected error occurred. Please try again later."
      ),
      500
    );
  }
};

// ============================================================================
// DELETE HANDLER - Soft Delete Flashcard
// ============================================================================

export const DELETE: APIRoute = async (context) => {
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

    const paramsResult = GetFlashcardParamsSchema.safeParse({ id: flashcardId });

    if (!paramsResult.success) {
      return jsonResponse(
        createErrorResponse("BAD_REQUEST", "Invalid flashcard ID format", {
          validation_errors: paramsResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    // ========================================================================
    // Step 3: Delete Flashcard via Service
    // ========================================================================
    const result = await deleteFlashcard(
      supabase,
      userId,
      paramsResult.data.id
    );

    // ========================================================================
    // Step 4: Return Success Response (200 OK)
    // ========================================================================
    return jsonResponse(result, 200);

  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle flashcard not found (404 Not Found)
    if (error instanceof FlashcardNotFoundError) {
      return jsonResponse(
        createErrorResponse(
          "NOT_FOUND",
          "Flashcard not found"
        ),
        404
      );
    }

    // Handle transaction errors (500 Internal Server Error)
    if (error instanceof TransactionError) {
      console.error("[DELETE /api/flashcards/:id] Transaction error:", {
        error: error.message,
        originalError: error.originalError,
        timestamp: new Date().toISOString(),
      });

      return jsonResponse(
        createErrorResponse(
          "INTERNAL_ERROR",
          "Failed to delete flashcard"
        ),
        500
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
    console.error("[DELETE /api/flashcards/:id] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse(
        "INTERNAL_ERROR",
        "An unexpected error occurred. Please try again later."
      ),
      500
    );
  }
};
