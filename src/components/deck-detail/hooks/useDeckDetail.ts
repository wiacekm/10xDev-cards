/**
 * useDeckDetail - Hook for fetching deck details and cards
 *
 * Provides data fetching for the deck detail view with caching and refetching.
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { UseDeckDetailReturn, DeckDetailDTO, FlashcardListItemDTO } from "../types";
import { fetchDeckDetail, fetchDeckCards } from "../api";

// ============================================================================
// QUERY KEYS
// ============================================================================

/**
 * Query keys for deck detail queries
 */
export const deckDetailQueryKeys = {
  all: ["deck-detail"] as const,
  detail: (id: string) => ["deck-detail", "detail", id] as const,
  cards: (id: string) => ["deck-detail", "cards", id] as const,
};

// ============================================================================
// MAIN HOOK
// ============================================================================

/**
 * Hook for fetching deck details and its cards
 *
 * @param deckId - UUID of the deck to fetch
 * @returns Deck data, cards, loading state, error, and refetch function
 */
export function useDeckDetail(deckId: string): UseDeckDetailReturn {
  const queryClient = useQueryClient();

  // Fetch deck details
  const deckQuery = useQuery({
    queryKey: deckDetailQueryKeys.detail(deckId),
    queryFn: () => fetchDeckDetail(deckId),
    staleTime: 30_000, // 30 seconds
    retry: (failureCount, error) => {
      // Don't retry on 404 errors
      if (error instanceof Error && error.message.includes("404")) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Fetch deck cards (only for manual decks, but we fetch anyway for simplicity)
  const cardsQuery = useQuery({
    queryKey: deckDetailQueryKeys.cards(deckId),
    queryFn: () => fetchDeckCards(deckId),
    staleTime: 30_000, // 30 seconds
    enabled: !!deckQuery.data, // Only fetch cards after deck is loaded
    select: (data) => data.data,
  });

  // Combined refetch function
  const refetch = () => {
    deckQuery.refetch();
    cardsQuery.refetch();
  };

  // Combine loading states
  const isLoading = deckQuery.isLoading || (deckQuery.data && cardsQuery.isLoading);

  // Use deck query error as primary
  const error = deckQuery.error || cardsQuery.error;

  return {
    deck: deckQuery.data,
    cards: cardsQuery.data ?? [],
    isLoading: !!isLoading,
    error: error as Error | null,
    refetch,
  };
}

// ============================================================================
// HELPER HOOKS
// ============================================================================

/**
 * Hook to invalidate deck detail queries
 * Useful after mutations
 */
export function useInvalidateDeckDetail() {
  const queryClient = useQueryClient();

  return {
    invalidateDeck: (deckId: string) => {
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.detail(deckId) });
    },
    invalidateCards: (deckId: string) => {
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.cards(deckId) });
    },
    invalidateAll: (deckId: string) => {
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.detail(deckId) });
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.cards(deckId) });
    },
  };
}
