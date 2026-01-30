/**
 * API client functions for Dashboard view
 *
 * Fetches total flashcards count and decks list.
 * GET /api/flashcards/due, GET /api/review-logs, POST /api/sessions are not yet implemented - use placeholders in hook.
 */

import type { PaginatedResponse, FlashcardListItemDTO, DecksListResponseDTO } from "../../types";

// ============================================================================
// FETCH TOTAL FLASHCARDS
// ============================================================================

/**
 * Fetch total count of user's flashcards
 * Uses GET /api/flashcards?page=1&limit=1 and returns pagination.total
 */
export async function fetchFlashcardsTotal(): Promise<number> {
  const response = await fetch("/api/flashcards?page=1&limit=1");

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    throw new Error("Nie udało się pobrać liczby fiszek");
  }

  const result: PaginatedResponse<FlashcardListItemDTO> = await response.json();
  return result.pagination?.total ?? 0;
}

// ============================================================================
// FETCH DECKS
// ============================================================================

/**
 * Fetch all decks for the user (non-archived, all types)
 * Used for "Start Learning" deck selector
 */
export async function fetchDecks(): Promise<DecksListResponseDTO> {
  const response = await fetch("/api/decks");

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    throw new Error("Nie udało się pobrać talii");
  }

  return response.json();
}
