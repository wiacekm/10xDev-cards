/**
 * useDecksQuery - Hook for fetching decks with React Query
 *
 * Provides data fetching for the decks list with caching and refetching.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  DecksFilterState,
  UseDecksQueryReturn,
  UseDeckMutationsReturn,
  DeckListItemDTO,
  TagDTO,
  CreateDeckCommand,
  UpdateDeckCommand,
  DeckDetailDTO,
  SuccessResponse,
} from '../types';
import {
  fetchDecks,
  fetchTags,
  createDeck,
  updateDeck,
  deleteDeck,
  fetchDynamicDeckCount,
} from '../api';

// ============================================================================
// QUERY KEYS
// ============================================================================

/**
 * Query keys for decks-related queries
 */
export const decksQueryKeys = {
  all: ['decks'] as const,
  list: (filters: DecksFilterState) => ['decks', 'list', filters] as const,
  detail: (id: string) => ['decks', 'detail', id] as const,
  count: (tagIds: string[]) => ['decks', 'count', tagIds] as const,
};

/**
 * Query keys for tags-related queries
 */
export const tagsQueryKeys = {
  all: ['tags'] as const,
  list: () => ['tags', 'list'] as const,
};

// ============================================================================
// DECKS QUERY HOOK
// ============================================================================

/**
 * Hook for fetching decks list with filters
 *
 * @param filters - Current filter state
 * @returns Query result with decks data
 */
export function useDecksQuery(filters: DecksFilterState): UseDecksQueryReturn {
  const query = useQuery({
    queryKey: decksQueryKeys.list(filters),
    queryFn: () => fetchDecks(filters),
    staleTime: 30000, // 30 seconds
    select: (data) => data.decks,
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}

// ============================================================================
// TAGS QUERY HOOK
// ============================================================================

/**
 * Hook for fetching available tags
 *
 * @param initialTags - Initial tags data (SSR)
 * @returns Query result with tags data
 */
export function useAvailableTagsQuery(initialTags?: TagDTO[]): { data: TagDTO[] } {
  const query = useQuery({
    queryKey: tagsQueryKeys.list(),
    queryFn: fetchTags,
    staleTime: 300000, // 5 minutes
    initialData: initialTags,
  });

  return {
    data: query.data ?? [],
  };
}

// ============================================================================
// DECK MUTATIONS HOOK
// ============================================================================

/**
 * Hook for deck CRUD mutations
 *
 * @returns Object with create, update, and delete mutation handlers
 */
export function useDeckMutations(): UseDeckMutationsReturn {
  const queryClient = useQueryClient();

  // Create deck mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateDeckCommand) => createDeck(data),
    onSuccess: () => {
      // Invalidate decks list to refetch
      queryClient.invalidateQueries({ queryKey: decksQueryKeys.all });
    },
  });

  // Update deck mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateDeckCommand }) =>
      updateDeck(id, data),
    onSuccess: (_, variables) => {
      // Invalidate both list and detail queries
      queryClient.invalidateQueries({ queryKey: decksQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: decksQueryKeys.detail(variables.id) });
    },
  });

  // Delete deck mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDeck(id),
    onSuccess: () => {
      // Invalidate decks list to refetch
      queryClient.invalidateQueries({ queryKey: decksQueryKeys.all });
    },
  });

  return {
    createDeck: {
      mutate: createMutation.mutate,
      mutateAsync: createMutation.mutateAsync,
      isPending: createMutation.isPending,
      error: createMutation.error as Error | null,
    },
    updateDeck: {
      mutate: updateMutation.mutate,
      mutateAsync: updateMutation.mutateAsync,
      isPending: updateMutation.isPending,
      error: updateMutation.error as Error | null,
    },
    deleteDeck: {
      mutate: deleteMutation.mutate,
      mutateAsync: deleteMutation.mutateAsync,
      isPending: deleteMutation.isPending,
      error: deleteMutation.error as Error | null,
    },
  };
}

// ============================================================================
// DYNAMIC DECK COUNT HOOK
// ============================================================================

/**
 * Debounce delay for live count queries (ms)
 */
const COUNT_DEBOUNCE_MS = 500;

/**
 * Hook for fetching dynamic deck card count with debouncing
 *
 * @param tagIds - Array of tag IDs to count matching cards
 * @param enabled - Whether the query should run
 * @returns Count result with loading state
 */
export function useDynamicDeckCount(
  tagIds: string[],
  enabled: boolean = true
): { count: number | null; isLoading: boolean; error: Error | null } {
  const query = useQuery({
    queryKey: decksQueryKeys.count(tagIds),
    queryFn: () => fetchDynamicDeckCount(tagIds),
    enabled: enabled && tagIds.length > 0,
    staleTime: 10000, // 10 seconds
  });

  return {
    count: query.data ?? null,
    isLoading: query.isLoading || query.isFetching,
    error: query.error as Error | null,
  };
}
