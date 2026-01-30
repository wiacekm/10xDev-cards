/**
 * useUpdateDeck - Hook for updating deck details
 *
 * Provides mutation for updating deck name, description, and filters.
 */

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { UseUpdateDeckReturn, UpdateDeckCommand } from "../types";
import { updateDeck } from "../api";
import { deckDetailQueryKeys } from "./useDeckDetail";
import { decksQueryKeys } from "@/components/decks/hooks/useDecksQuery";

// ============================================================================
// MAIN HOOK
// ============================================================================

/**
 * Hook for updating deck details
 *
 * @param deckId - UUID of the deck to update
 * @returns Update function and loading state
 */
export function useUpdateDeck(deckId: string): UseUpdateDeckReturn {
  const queryClient = useQueryClient();

  // Update deck mutation
  const updateDeckMutation = useMutation({
    mutationFn: (data: UpdateDeckCommand) => updateDeck(deckId, data),
    onSuccess: () => {
      // Invalidate deck detail query
      queryClient.invalidateQueries({ queryKey: deckDetailQueryKeys.detail(deckId) });

      // Also invalidate decks list to reflect changes there
      queryClient.invalidateQueries({ queryKey: decksQueryKeys.all });

      // Show success toast
      toast.success("Talia została zaktualizowana");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Nie udało się zaktualizować talii"
      );
    },
  });

  // Update handler
  const updateDeckHandler = useCallback(
    async (data: UpdateDeckCommand) => {
      await updateDeckMutation.mutateAsync(data);
    },
    [updateDeckMutation]
  );

  return {
    updateDeck: updateDeckHandler,
    isUpdating: updateDeckMutation.isPending,
  };
}
