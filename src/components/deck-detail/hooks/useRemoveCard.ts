/**
 * useRemoveCard - Hook for removing a card from a manual deck
 *
 * Provides mutation for removing cards with optimistic updates
 * and proper error handling.
 */

import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { UseRemoveCardReturn } from "../types";
import { removeCardFromDeck } from "../api";
import { deckDetailQueryKeys } from "./useDeckDetail";

// ============================================================================
// MAIN HOOK
// ============================================================================

/**
 * Hook for removing a card from a deck
 *
 * @param deckId - UUID of the deck to remove card from
 * @returns Remove function, loading state, and currently removing card ID
 */
export function useRemoveCard(deckId: string): UseRemoveCardReturn {
  const queryClient = useQueryClient();

  // Track which card is being removed (for UI feedback)
  const [removingCardId, setRemovingCardId] = useState<string | null>(null);

  // Remove card mutation
  const removeCardMutation = useMutation({
    mutationFn: (cardId: string) => {
      setRemovingCardId(cardId);
      return removeCardFromDeck(deckId, cardId);
    },
    onSuccess: () => {
      // Invalidate deck queries to refresh data
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.detail(deckId) });
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.cards(deckId) });

      // Show success toast
      toast.success("Fiszka usunięta z talii");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Nie udało się usunąć fiszki z talii"
      );
    },
    onSettled: () => {
      // Clear removing state regardless of success/failure
      setRemovingCardId(null);
    },
  });

  // Remove card handler
  const removeCard = useCallback(
    async (cardId: string) => {
      await removeCardMutation.mutateAsync(cardId);
    },
    [removeCardMutation]
  );

  return {
    removeCard,
    isRemoving: removeCardMutation.isPending,
    removingCardId,
  };
}
