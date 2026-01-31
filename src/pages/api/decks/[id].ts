/**
 * API Routes for /api/decks/:id
 *
 * GET /api/decks/:id
 *   Get single deck with details.
 *
 * PATCH /api/decks/:id
 *   Update an existing deck.
 *
 * DELETE /api/decks/:id
 *   Soft delete a deck (sets is_archived flag).
 *
 * NOTE: Currently only manual decks are supported.
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import type { DeckDetailDTO, SuccessResponse, ErrorResponse } from "@/types";
import { logError } from "@/lib/log-error";

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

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

function jsonResponse(body: unknown, status: number, additionalHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...additionalHeaders,
    },
  });
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const DeckIdSchema = z.string().uuid("Invalid deck ID format");

const UpdateDeckSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional().nullable(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: "At least one field must be provided",
  });

// ============================================================================
// API ROUTE HANDLERS
// ============================================================================

export const prerender = false;

// ============================================================================
// GET /api/decks/:id - Get single deck
// ============================================================================

export const GET: APIRoute = async (context) => {
  try {
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
    }
    const supabase = context.locals.supabase;
    const userId = user.id;

    // Validate deck ID
    const deckId = context.params.id;
    if (!deckId) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Deck ID is required"), 400);
    }

    const idParseResult = DeckIdSchema.safeParse(deckId);

    if (!idParseResult.success) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Invalid deck ID format"), 400);
    }

    // Fetch deck
    const { data: deck, error } = await supabase
      .from("decks")
      .select("*")
      .eq("id", deckId)
      .eq("user_id", userId)
      .single();

    if (error || !deck) {
      return jsonResponse(createErrorResponse("NOT_FOUND", "Deck not found or not owned by user"), 404);
    }

    // Get card count
    const { count: cardCount } = await supabase
      .from("card_decks")
      .select("*", { count: "exact", head: true })
      .eq("deck_id", deck.id);

    // Get due cards count (cards with due date in the past or null)
    const now = new Date().toISOString();
    const { data: dueCards } = await supabase.from("card_decks").select("card_id").eq("deck_id", deck.id);

    let dueCount = 0;
    if (dueCards && dueCards.length > 0) {
      const cardIds = dueCards.map((cd) => cd.card_id);
      const { count } = await supabase
        .from("flashcards")
        .select("*", { count: "exact", head: true })
        .in("id", cardIds)
        .or(`due.is.null,due.lte.${now}`);
      dueCount = count || 0;
    }

    const response: DeckDetailDTO = {
      id: deck.id,
      name: deck.name,
      description: deck.description,
      type: "manual", // All decks are manual for now
      card_count: cardCount || 0,
      due_count: dueCount,
      is_archived: deck.is_archived,
      created_at: deck.created_at,
      updated_at: deck.updated_at,
    };

    return jsonResponse(response, 200);
  } catch (error) {
    logError("[GET /api/decks/:id] Unexpected error", error);
    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500);
  }
};

// ============================================================================
// PATCH /api/decks/:id - Update deck
// ============================================================================

export const PATCH: APIRoute = async (context) => {
  try {
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
    }
    const supabase = context.locals.supabase;
    const userId = user.id;

    // Validate deck ID
    const deckId = context.params.id;
    if (!deckId) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Deck ID is required"), 400);
    }

    const idParseResult = DeckIdSchema.safeParse(deckId);

    if (!idParseResult.success) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Invalid deck ID format"), 400);
    }

    // Check if deck exists and belongs to user
    const { data: existingDeck, error: fetchError } = await supabase
      .from("decks")
      .select("*")
      .eq("id", deckId)
      .eq("user_id", userId)
      .single();

    if (fetchError || !existingDeck) {
      return jsonResponse(createErrorResponse("NOT_FOUND", "Deck not found or not owned by user"), 404);
    }

    // Parse request body
    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return jsonResponse(createErrorResponse("INVALID_JSON", "Invalid JSON in request body"), 400);
    }

    // Validate request body
    const parseResult = UpdateDeckSchema.safeParse(body);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request data", {
          validation_errors: parseResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    const command = parseResult.data;

    // Build update object
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (command.name !== undefined) {
      updateData.name = command.name;
    }
    if (command.description !== undefined) {
      updateData.description = command.description;
    }

    // Update deck
    const { data: updatedDeck, error: updateError } = await supabase
      .from("decks")
      .update(updateData)
      .eq("id", deckId)
      .select()
      .single();

    if (updateError) {
      console.error("[PATCH /api/decks/:id] Update error:", updateError);
      return jsonResponse(createErrorResponse("DATABASE_ERROR", "Failed to update deck"), 500);
    }

    // Get card count for response
    const { count: cardCount } = await supabase
      .from("card_decks")
      .select("*", { count: "exact", head: true })
      .eq("deck_id", deckId);

    const response: DeckDetailDTO = {
      id: updatedDeck.id,
      name: updatedDeck.name,
      description: updatedDeck.description,
      type: "manual",
      card_count: cardCount || 0,
      due_count: 0,
      is_archived: updatedDeck.is_archived,
      created_at: updatedDeck.created_at,
      updated_at: updatedDeck.updated_at,
    };

    return jsonResponse(response, 200);
  } catch (error) {
    logError("[PATCH /api/decks/:id] Unexpected error", error);
    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500);
  }
};

// ============================================================================
// DELETE /api/decks/:id - Soft delete deck
// ============================================================================

export const DELETE: APIRoute = async (context) => {
  try {
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
    }
    const supabase = context.locals.supabase;
    const userId = user.id;

    // Validate deck ID
    const deckId = context.params.id;
    if (!deckId) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Deck ID is required"), 400);
    }

    const idParseResult = DeckIdSchema.safeParse(deckId);

    if (!idParseResult.success) {
      return jsonResponse(createErrorResponse("VALIDATION_ERROR", "Invalid deck ID format"), 400);
    }

    // Check if deck exists and belongs to user
    const { data: existingDeck, error: fetchError } = await supabase
      .from("decks")
      .select("id")
      .eq("id", deckId)
      .eq("user_id", userId)
      .single();

    if (fetchError || !existingDeck) {
      return jsonResponse(createErrorResponse("NOT_FOUND", "Deck not found or not owned by user"), 404);
    }

    // Soft delete (archive) the deck
    const { error: updateError } = await supabase
      .from("decks")
      .update({
        is_archived: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", deckId);

    if (updateError) {
      console.error("[DELETE /api/decks/:id] Update error:", updateError);
      return jsonResponse(createErrorResponse("DATABASE_ERROR", "Failed to delete deck"), 500);
    }

    const response: SuccessResponse = {
      success: true,
      message: "Deck archived successfully",
    };

    return jsonResponse(response, 200);
  } catch (error) {
    logError("[DELETE /api/decks/:id] Unexpected error", error);
    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500);
  }
};
