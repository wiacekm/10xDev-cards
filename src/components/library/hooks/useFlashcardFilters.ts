/**
 * useFlashcardFilters - Hook for managing flashcard filters synchronized with URL
 *
 * This hook reads filter state from URL query parameters and provides
 * methods to update filters while maintaining URL synchronization.
 * Enables bookmarking, sharing, and browser back/forward navigation.
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import type {
  FlashcardsFilterState,
  SortOption,
  StateFilterOption,
  UseFlashcardFiltersReturn,
} from '../types';
import { DEFAULT_FILTERS } from '../types';
import type { CardState } from '../../../types';

/**
 * Valid sort options for validation
 */
const VALID_SORT_OPTIONS: SortOption[] = [
  'created_at:desc',
  'created_at:asc',
  'updated_at:desc',
  'due:asc',
];

/**
 * Valid state options for validation
 */
const VALID_STATE_OPTIONS: StateFilterOption[] = [
  'all',
  'new',
  'learning',
  'review',
  'relearning',
];

/**
 * Parse filters from URL search params
 */
function parseFiltersFromURL(): FlashcardsFilterState {
  if (typeof window === 'undefined') {
    return DEFAULT_FILTERS;
  }

  const searchParams = new URLSearchParams(window.location.search);

  const q = searchParams.get('q') ?? '';
  const tagsParam = searchParams.get('tags');
  const tags = tagsParam ? tagsParam.split(',').filter(Boolean) : [];
  const deck_id = searchParams.get('deck_id') || null;

  const stateParam = searchParams.get('state') as StateFilterOption;
  const state = VALID_STATE_OPTIONS.includes(stateParam) ? stateParam : 'all';

  const archived = searchParams.get('archived') === 'true';

  const sortParam = searchParams.get('sort') as SortOption;
  const sort = VALID_SORT_OPTIONS.includes(sortParam) ? sortParam : 'created_at:desc';

  const pageParam = searchParams.get('page');
  const page = pageParam ? Math.max(1, parseInt(pageParam, 10) || 1) : 1;

  return {
    q,
    tags,
    deck_id,
    state,
    archived,
    sort,
    page,
  };
}

/**
 * Build URL search params from filters (only non-default values)
 */
function buildURLFromFilters(filters: FlashcardsFilterState): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q) {
    params.set('q', filters.q);
  }
  if (filters.tags.length > 0) {
    params.set('tags', filters.tags.join(','));
  }
  if (filters.deck_id) {
    params.set('deck_id', filters.deck_id);
  }
  if (filters.state !== 'all') {
    params.set('state', filters.state);
  }
  if (filters.archived) {
    params.set('archived', 'true');
  }
  if (filters.sort !== 'created_at:desc') {
    params.set('sort', filters.sort);
  }
  if (filters.page > 1) {
    params.set('page', filters.page.toString());
  }

  return params;
}

/**
 * Hook for managing flashcard filters with URL synchronization
 *
 * @returns Filter state and methods to update filters
 */
export function useFlashcardFilters(): UseFlashcardFiltersReturn {
  // Initialize state from URL
  const [filters, setFiltersState] = useState<FlashcardsFilterState>(() => parseFiltersFromURL());

  /**
   * Update filters and sync to URL
   */
  const setFilters = useCallback((updates: Partial<FlashcardsFilterState>) => {
    setFiltersState((prevFilters) => {
      const newFilters = { ...prevFilters, ...updates };

      // Reset page to 1 when filters change (except when only page changes)
      const filterKeysChanged = Object.keys(updates).filter((key) => key !== 'page');
      if (filterKeysChanged.length > 0 && updates.page === undefined) {
        newFilters.page = 1;
      }

      // Update URL without page reload
      const params = buildURLFromFilters(newFilters);
      const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;

      window.history.pushState({}, '', newUrl);

      return newFilters;
    });
  }, []);

  /**
   * Clear all filters to defaults
   */
  const clearFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    window.history.pushState({}, '', window.location.pathname);
  }, []);

  /**
   * Check if any filters are active (non-default)
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.q !== '' ||
      filters.tags.length > 0 ||
      filters.deck_id !== null ||
      filters.state !== 'all' ||
      filters.archived !== false
    );
  }, [filters.q, filters.tags, filters.deck_id, filters.state, filters.archived]);

  /**
   * Handle browser back/forward navigation
   */
  useEffect(() => {
    const handlePopState = () => {
      setFiltersState(parseFiltersFromURL());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return {
    filters,
    setFilters,
    clearFilters,
    hasActiveFilters,
  };
}
