/**
 * useDecksFilters - Hook for managing deck filters state
 *
 * Provides filter state management for the decks list view.
 * Simple state management without URL synchronization (decks list is simpler than library).
 */

import { useState, useCallback, useMemo } from "react";
import type { DecksFilterState, UseDecksFiltersReturn } from "../types";
import { DEFAULT_DECKS_FILTERS } from "../types";

/**
 * Hook for managing deck filters
 *
 * @returns Filter state and methods to update filters
 */
export function useDecksFilters(): UseDecksFiltersReturn {
  const [filters, setFilters] = useState<DecksFilterState>(DEFAULT_DECKS_FILTERS);

  /**
   * Update filters with partial update
   */
  const updateFilters = useCallback((updates: Partial<DecksFilterState>) => {
    setFilters((prev) => ({ ...prev, ...updates }));
  }, []);

  /**
   * Reset all filters to defaults
   */
  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_DECKS_FILTERS);
  }, []);

  /**
   * Check if any filters are active (non-default)
   */
  const hasActiveFilters = useMemo(() => {
    return filters.type !== "all" || filters.include_archived !== false;
  }, [filters.type, filters.include_archived]);

  return {
    filters,
    updateFilters,
    resetFilters,
    hasActiveFilters,
  };
}
