/**
 * API Route for DELETE /api/decks/:id/cards/:card_id
 *
 * Removes a card from a manual deck by deleting the association in the
 * card_decks junction table. Only works with manual decks; dynamic decks
 * cannot have cards manually removed.
 *
 * @example
 * // Success response (200)
 * { "success": true, "message": "Card removed from deck", "card_count": 47 }
 *
 * @throws {401} Unauthorized - User not authenticated
 * @throws {400} Bad Request - Invalid UUID or dynamic deck
 * @throws {404} Not Found - Deck, card, or association not found
 * @throws {500} Internal Server Error - Database error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { removeCardFromDeck } from "@/lib/services/deck.service";
import type { ErrorResponse, RemoveCardFromDeckResponseDTO } from "@/types";

// ============================================================================
// VALIDATION SCHEMA (Step 1)
// ============================================================================

/**
 * Schema for path parameters: deck id and card_id.
 * Validates UUID format before any processing.
 */
const pathParamsSchema = z.object({
  id: z.string().uuid("Invalid deck ID format"),
  card_id: z.string().uuid("Invalid card ID format"),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a standardized error response object for API errors.
 *
 * @param code - Error code (e.g. UNAUTHORIZED, VALIDATION_ERROR)
 * @param message - Human-readable error message
 * @param details - Optional details (e.g. field, value for validation errors)
 * @returns ErrorResponse conforming to API error format
 */
function createErrorResponse(code: string, message: string, details?: Record<string, unknown>): ErrorResponse {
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
 * Creates a JSON Response with proper Content-Type header.
 *
 * @param body - Response body (will be JSON.stringify'd)
 * @param status - HTTP status code
 * @returns Response with application/json Content-Type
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
// API ROUTE HANDLER (Step 2)
// ============================================================================

export const prerender = false;

/**
 * DELETE /api/decks/:id/cards/:card_id
 *
 * Removes a single card from a manual deck. Validates deck ownership (RLS),
 * deck type (manual only), card existence, and card-deck association before
 * deleting the association. Returns updated card count on success.
 *
 * @param context - Astro API route context (locals.supabase, params)
 * @returns 200 with RemoveCardFromDeckResponseDTO, or 4xx/5xx with ErrorResponse
 */
export const DELETE: APIRoute = async (context) => {
  const supabase = context.locals.supabase;

  // Step 3: Authentication check
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
  }

  // Step 4: Extract and validate path parameters
  const { id, card_id } = context.params;

  const paramsValidation = pathParamsSchema.safeParse({ id, card_id });

  if (!paramsValidation.success) {
    const firstError = paramsValidation.error.errors[0];
    const field = firstError.path[0] as string;
    return jsonResponse(
      createErrorResponse("VALIDATION_ERROR", "Invalid parameter format", {
        field,
        value: field === "id" ? id : card_id,
        issue: firstError.message,
      }),
      400
    );
  }

  const { id: deckId, card_id: cardId } = paramsValidation.data;

  try {
    const result = await removeCardFromDeck(supabase, deckId, cardId);

    if (!result.success && result.error) {
      return jsonResponse(createErrorResponse(result.error.code, result.error.message), result.error.status);
    }

    const response: RemoveCardFromDeckResponseDTO = {
      success: true,
      message: "Card removed from deck",
      card_count: result.cardCount,
    };
    return jsonResponse(response, 200);
  } catch (error) {
    // eslint-disable-next-line no-console -- intentional server-side error logging
    console.error("[DELETE /api/decks/:id/cards/:card_id] Unexpected error:", error);
    return jsonResponse(createErrorResponse("INTERNAL_SERVER_ERROR", "An unexpected error occurred"), 500);
  }
};
