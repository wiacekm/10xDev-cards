/**
 * useAddCards - Hook for searching and adding cards to a manual deck
 *
 * Provides search functionality with debounce, selection management,
 * and mutation for adding selected cards to the deck.
 */

import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { UseAddCardsReturn, FlashcardListItemDTO } from "../types";
import { searchFlashcards, addCardsToDeck } from "../api";
import { deckDetailQueryKeys } from "./useDeckDetail";
import { useDebounce } from "@/components/decks/hooks/useDebounce";

// ============================================================================
// CONSTANTS
// ============================================================================

const SEARCH_DEBOUNCE_MS = 500;
const MIN_SEARCH_LENGTH = 2;
const SEARCH_RESULTS_LIMIT = 20;

// ============================================================================
// QUERY KEYS
// ============================================================================

export const searchQueryKeys = {
  search: (query: string) => ["flashcards", "search", query] as const,
};

// ============================================================================
// MAIN HOOK
// ============================================================================

/**
 * Hook for managing card search and selection for adding to a deck
 *
 * @param deckId - UUID of the deck to add cards to
 * @param currentCardIds - Array of card IDs already in the deck (to exclude from results)
 * @returns Search state, selection state, and mutation functions
 */
export function useAddCards(deckId: string, currentCardIds: string[]): UseAddCardsReturn {
  const queryClient = useQueryClient();

  // Search query state
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, SEARCH_DEBOUNCE_MS);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Search query
  const searchQueryResult = useQuery({
    queryKey: searchQueryKeys.search(debouncedQuery),
    queryFn: () => searchFlashcards(debouncedQuery, SEARCH_RESULTS_LIMIT),
    enabled: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: 60_000, // 1 minute cache
    select: (data) => data.data,
  });

  // Filter out cards already in deck and memoize results
  const searchResults = useMemo(() => {
    if (!searchQueryResult.data) return [];

    const currentIdsSet = new Set(currentCardIds);
    return searchQueryResult.data.filter((card) => !currentIdsSet.has(card.id));
  }, [searchQueryResult.data, currentCardIds]);

  // Add cards mutation
  const addCardsMutation = useMutation({
    mutationFn: (cardIds: string[]) => addCardsToDeck(deckId, cardIds),
    onSuccess: (response) => {
      // Invalidate deck queries to refresh data
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.detail(deckId) });
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.cards(deckId) });

      // Show success toast
      const count = response.added;
      if (count === 1) {
        toast.success("Dodano 1 fiszkę do talii");
      } else if (count >= 2 && count <= 4) {
        toast.success(`Dodano ${count} fiszki do talii`);
      } else {
        toast.success(`Dodano ${count} fiszek do talii`);
      }

      // Clear selection
      setSelectedIds(new Set());
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Nie udało się dodać fiszek do talii");
    },
  });

  // Toggle selection handler
  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  // Clear selection handler
  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  // Add selected cards handler
  const addSelectedCards = useCallback(async () => {
    if (selectedIds.size === 0) return;

    const cardIdsArray = Array.from(selectedIds);
    await addCardsMutation.mutateAsync(cardIdsArray);
  }, [selectedIds, addCardsMutation]);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching: searchQueryResult.isLoading || searchQueryResult.isFetching,
    selectedIds,
    toggleSelection,
    clearSelection,
    addSelectedCards,
    isAdding: addCardsMutation.isPending,
  };
}
