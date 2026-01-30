/**
 * useFlashcardSelection - Hook for managing flashcard selection state
 *
 * Provides selection state management with support for single selection,
 * select all, and selection clearing. Selection is reset when filters change.
 */

import { useState, useCallback, useMemo, useEffect } from "react";
import type { UseFlashcardSelectionReturn, FlashcardsFilterState } from "../types";

/**
 * Hook for managing flashcard selection
 *
 * @param filters - Current filter state (for resetting selection on filter changes)
 * @param currentPageIds - IDs of flashcards on the current page
 * @returns Selection state and methods
 */
export function useFlashcardSelection(
  filters: FlashcardsFilterState,
  currentPageIds: string[]
): UseFlashcardSelectionReturn {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  /**
   * Toggle selection for a single flashcard
   */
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

  /**
   * Select all flashcards on current page
   */
  const selectAll = useCallback((ids: string[]) => {
    setSelectedIds(new Set(ids));
  }, []);

  /**
   * Deselect all flashcards
   */
  const deselectAll = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  /**
   * Clear selection (alias for deselectAll)
   */
  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  /**
   * Check if all items on current page are selected
   */
  const isAllOnPageSelected = useMemo(() => {
    if (currentPageIds.length === 0) return false;
    return currentPageIds.every((id) => selectedIds.has(id));
  }, [currentPageIds, selectedIds]);

  /**
   * Get count of selected items
   */
  const selectedCount = selectedIds.size;

  /**
   * Reset selection when filters or page changes
   */
  useEffect(() => {
    clearSelection();
    // Dependencies: only the filter values that should trigger a reset
  }, [
    filters.page,
    filters.q,
    filters.tags.join(","),
    filters.state,
    filters.deck_id,
    filters.archived,
    clearSelection,
  ]);

  return {
    selectedIds,
    isAllOnPageSelected,
    toggleSelection,
    selectAll,
    deselectAll,
    clearSelection,
    selectedCount,
  };
}
