/**
 * Deck Service
 *
 * Business logic for deck operations including adding/removing cards from decks.
 * Handles validation, authorization, and database interactions.
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type { AddCardsToDeckResponseDTO, DeckType } from "@/types";

// ============================================================================
// REMOVE CARD FROM DECK - TYPES (Step 5)
// ============================================================================

/**
 * Result of removeCardFromDeck service call.
 * Either success with updated card count or error with code and status.
 */
export interface RemoveCardFromDeckResult {
  success: boolean;
  cardCount: number;
  error?: {
    code: string;
    message: string;
    status: number;
  };
}

// ============================================================================
// CUSTOM ERROR TYPES
// ============================================================================

/**
 * Custom error class for deck service errors
 * Includes error code and optional details for structured error handling
 */
export class DeckServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "DeckServiceError";
  }
}

// ============================================================================
// DECK SERVICE CLASS
// ============================================================================

export class DeckService {
  /**
   * Add multiple cards to a manual deck
   *
   * @param supabase - Supabase client instance
   * @param deckId - UUID of the deck to add cards to
   * @param userId - UUID of the authenticated user
   * @param cardIds - Array of flashcard UUIDs to add
   * @returns Response DTO with added count and total card count
   * @throws DeckServiceError if validation fails or operation cannot be completed
   */
  async addCardsToDeck(
    supabase: SupabaseClient,
    deckId: string,
    userId: string,
    cardIds: string[]
  ): Promise<AddCardsToDeckResponseDTO> {
    // Step 1: Validate deck exists, is owned by user, and is not archived
    const { data: deck, error: deckError } = await supabase
      .from("decks")
      .select("id, user_id, name, description, is_archived")
      .eq("id", deckId)
      .eq("user_id", userId)
      .eq("is_archived", false)
      .single();

    if (deckError || !deck) {
      throw new DeckServiceError("DECK_NOT_FOUND", "Deck not found", {
        deck_id: deckId,
      });
    }

    // Step 2: Determine deck type (for now, all decks are manual)
    // Dynamic decks would have filter metadata stored
    // This check is prepared for future implementation
    const isDynamic = false; // TODO: Implement deck type detection based on filter metadata

    if (isDynamic) {
      throw new DeckServiceError("INVALID_DECK_TYPE", "Cannot manually add cards to dynamic decks", {
        deck_id: deckId,
        deck_type: "dynamic",
      });
    }

    // Step 3: Validate all cards exist, are owned by user, and not archived
    const { data: cards, error: cardsError } = await supabase
      .from("flashcards")
      .select("id, user_id, is_archived")
      .in("id", cardIds)
      .eq("user_id", userId);

    if (cardsError) {
      console.error("[DeckService.addCardsToDeck] Error fetching cards:", cardsError);
      throw new DeckServiceError("DATABASE_ERROR", "Failed to validate cards", { error: cardsError.message });
    }

    // Check if all requested cards were found (and owned by user)
    const foundCardIds = cards?.map((c) => c.id) || [];
    const missingCardIds = cardIds.filter((id) => !foundCardIds.includes(id));

    if (missingCardIds.length > 0) {
      throw new DeckServiceError("CARDS_NOT_FOUND", "Some cards were not found", { missing_card_ids: missingCardIds });
    }

    // Check if any cards are archived
    const archivedCardIds = cards?.filter((c) => c.is_archived).map((c) => c.id) || [];
    if (archivedCardIds.length > 0) {
      throw new DeckServiceError("CARDS_ARCHIVED", "Cannot add archived cards to deck", {
        archived_card_ids: archivedCardIds,
      });
    }

    // Step 4: Find cards already in deck (to filter duplicates)
    const { data: existingAssociations, error: existingError } = await supabase
      .from("card_decks")
      .select("card_id")
      .eq("deck_id", deckId)
      .in("card_id", cardIds);

    if (existingError) {
      console.error("[DeckService.addCardsToDeck] Error checking existing associations:", existingError);
      throw new DeckServiceError("DATABASE_ERROR", "Failed to check existing card-deck associations", {
        error: existingError.message,
      });
    }

    const existingCardIds = existingAssociations?.map((a) => a.card_id) || [];
    const newCardIds = cardIds.filter((id) => !existingCardIds.includes(id));

    // Step 5: Insert new card-deck associations
    let addedCount = 0;

    if (newCardIds.length > 0) {
      const insertData = newCardIds.map((cardId) => ({
        card_id: cardId,
        deck_id: deckId,
        created_at: new Date().toISOString(),
      }));

      const { error: insertError } = await supabase.from("card_decks").insert(insertData);

      if (insertError) {
        console.error("[DeckService.addCardsToDeck] Error inserting associations:", insertError);
        throw new DeckServiceError("DATABASE_ERROR", "Failed to add cards to deck", { error: insertError.message });
      }

      addedCount = newCardIds.length;
    }

    // Step 6: Get updated total card count
    const { count: totalCount, error: countError } = await supabase
      .from("card_decks")
      .select("*", { count: "exact", head: true })
      .eq("deck_id", deckId);

    if (countError) {
      console.error("[DeckService.addCardsToDeck] Error getting card count:", countError);
      throw new DeckServiceError("DATABASE_ERROR", "Failed to get updated card count", { error: countError.message });
    }

    return {
      added: addedCount,
      deck_id: deckId,
      card_count: totalCount || 0,
    };
  }
}

// Export singleton instance
export const deckService = new DeckService();

// ============================================================================
// REMOVE CARD FROM DECK - HELPER (Step 7) & SERVICE (Steps 5–6)
// ============================================================================

/**
 * Determines deck type from name and description.
 * Dynamic decks use "🔍 " prefix and store filter config (tag_ids) in description JSON.
 * Ambiguous or invalid description is treated as manual.
 *
 * @param deck - Object with name and description (from decks table)
 * @returns 'dynamic' if 🔍 prefix and valid filter in description, otherwise 'manual'
 */
function determineDeckType(deck: { name: string; description: string | null }): DeckType {
  if (!deck.name.startsWith("🔍 ")) {
    return "manual";
  }
  try {
    if (deck.description) {
      const parsed = JSON.parse(deck.description) as { filter?: { tag_ids?: unknown } };
      if (parsed.filter && Array.isArray(parsed.filter.tag_ids)) {
        return "dynamic";
      }
    }
  } catch {
    // Invalid JSON or no filter - treat as manual
  }
  return "manual";
}

/**
 * Removes a card from a manual deck by deleting the card_decks association.
 * Only works with manual decks; dynamic decks cannot have cards manually removed.
 * Authorization is enforced via RLS (deck and card must belong to authenticated user).
 *
 * @param supabase - Supabase client (user context from RLS)
 * @param deckId - UUID of the deck
 * @param cardId - UUID of the card to remove
 * @returns RemoveCardFromDeckResult with success and cardCount, or error with code/status
 *          (DECK_NOT_FOUND 404, INVALID_DECK_TYPE 400, CARD_NOT_FOUND 404,
 *           ASSOCIATION_NOT_FOUND 404, INTERNAL_SERVER_ERROR 500)
 */
export async function removeCardFromDeck(
  supabase: SupabaseClient,
  deckId: string,
  cardId: string
): Promise<RemoveCardFromDeckResult> {
  // Step 6: Fetch deck and validate existence + type
  const { data: deck, error: deckError } = await supabase
    .from("decks")
    .select("id, name, description, is_archived")
    .eq("id", deckId)
    .eq("is_archived", false)
    .single();

  if (deckError || !deck) {
    return {
      success: false,
      cardCount: 0,
      error: {
        code: "DECK_NOT_FOUND",
        message: "Deck not found or access denied",
        status: 404,
      },
    };
  }

  const deckType = determineDeckType(deck);

  if (deckType === "dynamic") {
    return {
      success: false,
      cardCount: 0,
      error: {
        code: "INVALID_DECK_TYPE",
        message: "Cannot manually remove cards from dynamic decks",
        status: 400,
      },
    };
  }

  // Step 8: Verify card exists and belongs to user (RLS)
  const { data: card, error: cardError } = await supabase
    .from("flashcards")
    .select("id")
    .eq("id", cardId)
    .eq("is_archived", false)
    .single();

  if (cardError || !card) {
    return {
      success: false,
      cardCount: 0,
      error: {
        code: "CARD_NOT_FOUND",
        message: "Card not found or access denied",
        status: 404,
      },
    };
  }

  // Step 9: Verify card-deck association exists
  const { data: association, error: associationError } = await supabase
    .from("card_decks")
    .select("card_id, deck_id")
    .eq("deck_id", deckId)
    .eq("card_id", cardId)
    .single();

  if (associationError || !association) {
    return {
      success: false,
      cardCount: 0,
      error: {
        code: "ASSOCIATION_NOT_FOUND",
        message: "Card is not in this deck",
        status: 404,
      },
    };
  }

  // Step 10: Delete card-deck association
  const { error: deleteError } = await supabase.from("card_decks").delete().eq("deck_id", deckId).eq("card_id", cardId);

  if (deleteError) {
    // eslint-disable-next-line no-console -- intentional server-side error logging
    console.error("[removeCardFromDeck] Failed to remove card from deck:", deleteError);
    return {
      success: false,
      cardCount: 0,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to remove card from deck",
        status: 500,
      },
    };
  }

  // Step 11: Get updated card count
  const { count, error: countError } = await supabase
    .from("card_decks")
    .select("*", { count: "exact", head: true })
    .eq("deck_id", deckId);

  if (countError) {
    // eslint-disable-next-line no-console -- intentional server-side error logging
    console.error("[removeCardFromDeck] Failed to count cards:", countError);
  }

  const cardCount = count ?? 0;

  // Step 12: Return success
  return {
    success: true,
    cardCount,
  };
}
