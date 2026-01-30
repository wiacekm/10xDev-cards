/**
 * API Route for /api/decks/:id/cards
 *
 * POST /api/decks/:id/cards
 *   Add multiple flashcards to a manual deck.
 *   - Validates deck ownership and type (must be manual)
 *   - Validates card ownership and status (not archived)
 *   - Idempotent: duplicate cards are ignored
 *   - Returns count of newly added cards and total deck card count
 */

import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { DeckIdParamsSchema, AddCardsToDeckSchema } from "@/lib/validation/deck.validation";
import { deckService, DeckServiceError } from "@/lib/services/deck.service";
import type { AddCardsToDeckResponseDTO, ErrorResponse } from "@/types";

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a standardized error response object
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
 * Creates a JSON Response with proper headers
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
// API ROUTE HANDLERS
// ============================================================================

export const prerender = false;

// ============================================================================
// POST /api/decks/:id/cards - Add cards to deck
// ============================================================================

export const POST: APIRoute = async (context) => {
  try {
    const supabase = context.locals.supabase;
    
    // Step 1: Get user ID (using default for now, will use context.locals.user when auth is implemented)
    const userId = DEFAULT_USER_ID;
    
    // TODO: Uncomment when authentication is properly implemented
    // const user = context.locals.user;
    // if (!user) {
    //   return jsonResponse(
    //     createErrorResponse("UNAUTHORIZED", "Authentication required"),
    //     401
    //   );
    // }
    // const userId = user.id;

    // Step 2: Validate deck ID from path parameter
    const deckId = context.params.id;
    if (!deckId) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Deck ID is required"),
        400
      );
    }

    const deckIdValidation = DeckIdParamsSchema.safeParse({ id: deckId });
    if (!deckIdValidation.success) {
      return jsonResponse(
        createErrorResponse("INVALID_DECK_ID", "Deck ID must be a valid UUID", {
          field: "id",
          value: deckId,
        }),
        400
      );
    }

    // Step 3: Parse and validate request body
    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return jsonResponse(
        createErrorResponse("INVALID_JSON", "Invalid JSON in request body"),
        400
      );
    }

    const bodyValidation = AddCardsToDeckSchema.safeParse(body);
    if (!bodyValidation.success) {
      const firstError = bodyValidation.error.errors[0];
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", firstError.message, {
          field: "card_ids",
          errors: bodyValidation.error.flatten().fieldErrors,
        }),
        400
      );
    }

    // Step 4: Call service to add cards to deck
    const result: AddCardsToDeckResponseDTO = await deckService.addCardsToDeck(
      supabase,
      deckIdValidation.data.id,
      userId,
      bodyValidation.data.card_ids
    );

    // Step 5: Return success response
    return jsonResponse(result, 200);

  } catch (error) {
    console.error("[POST /api/decks/:id/cards] Error:", error);

    // Handle service-specific errors
    if (error instanceof DeckServiceError) {
      const statusCode = getStatusCodeForError(error.code);
      return jsonResponse(
        createErrorResponse(error.code, error.message, error.details),
        statusCode
      );
    }

    // Handle unexpected errors
    return jsonResponse(
      createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"),
      500
    );
  }
};

// ============================================================================
// HELPER: Map error codes to HTTP status codes
// ============================================================================

/**
 * Maps DeckServiceError codes to appropriate HTTP status codes
 */
function getStatusCodeForError(errorCode: string): number {
  const statusMap: Record<string, number> = {
    DECK_NOT_FOUND: 404,
    INVALID_DECK_TYPE: 400,
    CARDS_NOT_FOUND: 422,
    CARDS_ARCHIVED: 422,
    DATABASE_ERROR: 500,
  };
  
  return statusMap[errorCode] || 500;
}
