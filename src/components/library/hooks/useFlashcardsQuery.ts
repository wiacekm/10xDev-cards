/**
 * useFlashcardsQuery - Hook for fetching flashcards with React Query
 *
 * Provides data fetching, caching, and state management for the flashcards list.
 * Supports filtering, pagination, and sorting through the filters parameter.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  FlashcardsFilterState,
  FlashcardsQueryParams,
  UseFlashcardsQueryReturn,
} from '../types';
import { ITEMS_PER_PAGE } from '../types';
import type {
  FlashcardListItemDTO,
  PaginatedResponse,
  SuccessResponse,
  TagDTO,
  TagsListResponseDTO,
  DeckListItemDTO,
  DecksListResponseDTO,
} from '../../../types';

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Build query params from filter state
 */
function buildQueryParams(filters: FlashcardsFilterState): URLSearchParams {
  const params = new URLSearchParams();

  params.set('page', filters.page.toString());
  params.set('limit', ITEMS_PER_PAGE.toString());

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
  params.set('archived', filters.archived.toString());
  params.set('sort', filters.sort);

  return params;
}

/**
 * Fetch flashcards from API
 */
async function fetchFlashcards(
  filters: FlashcardsFilterState
): Promise<PaginatedResponse<FlashcardListItemDTO>> {
  const params = buildQueryParams(filters);
  const response = await fetch(`/api/flashcards?${params.toString()}`);

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    if (response.status === 429) {
      const data = await response.json();
      throw new Error(
        data.error?.message || 'Przekroczono limit zapytań. Spróbuj ponownie później.'
      );
    }
    throw new Error('Nie udało się pobrać fiszek');
  }

  return response.json();
}

/**
 * Delete a single flashcard
 */
async function deleteFlashcard(id: string): Promise<SuccessResponse> {
  const response = await fetch(`/api/flashcards/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    if (response.status === 404) {
      throw new Error('Fiszka nie istnieje lub została już usunięta');
    }
    const error = await response.json();
    throw new Error(error.error?.message ?? 'Nie udało się usunąć fiszki');
  }

  return response.json();
}

/**
 * Fetch available tags
 */
async function fetchTags(): Promise<TagDTO[]> {
  const response = await fetch('/api/tags?is_active=true');

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    throw new Error('Nie udało się pobrać tagów');
  }

  const data: TagsListResponseDTO = await response.json();
  return data.tags;
}

/**
 * Fetch available decks
 */
async function fetchDecks(): Promise<DeckListItemDTO[]> {
  const response = await fetch('/api/decks');

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    throw new Error('Nie udało się pobrać talii');
  }

  const data: DecksListResponseDTO = await response.json();
  return data.decks;
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const flashcardsQueryKeys = {
  all: ['flashcards'] as const,
  lists: () => [...flashcardsQueryKeys.all, 'list'] as const,
  list: (filters: FlashcardsFilterState) => [...flashcardsQueryKeys.lists(), filters] as const,
  details: () => [...flashcardsQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...flashcardsQueryKeys.details(), id] as const,
};

export const tagsQueryKeys = {
  all: ['tags'] as const,
  active: () => [...tagsQueryKeys.all, 'active'] as const,
};

export const decksQueryKeys = {
  all: ['decks'] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook for fetching paginated flashcards with filters
 */
export function useFlashcardsQuery(filters: FlashcardsFilterState): UseFlashcardsQueryReturn {
  const query = useQuery({
    queryKey: flashcardsQueryKeys.list(filters),
    queryFn: () => fetchFlashcards(filters),
    placeholderData: (previousData) => previousData,
    staleTime: 30_000, // 30 seconds cache
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Hook for fetching available tags
 */
export function useAvailableTagsQuery(initialTags?: TagDTO[]) {
  return useQuery({
    queryKey: tagsQueryKeys.active(),
    queryFn: fetchTags,
    initialData: initialTags,
    staleTime: 5 * 60_000, // 5 minutes cache
  });
}

/**
 * Hook for fetching available decks
 */
export function useAvailableDecksQuery(initialDecks?: DeckListItemDTO[]) {
  return useQuery({
    queryKey: decksQueryKeys.all,
    queryFn: fetchDecks,
    initialData: initialDecks,
    staleTime: 5 * 60_000, // 5 minutes cache
  });
}

/**
 * Hook for deleting a single flashcard
 */
export function useDeleteFlashcard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteFlashcard,
    onSuccess: () => {
      // Invalidate flashcards list to refetch
      queryClient.invalidateQueries({ queryKey: flashcardsQueryKeys.all });
    },
  });
}

/**
 * Hook for bulk deleting flashcards
 */
export function useBulkDeleteFlashcards() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map(deleteFlashcard));

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      if (failed > 0 && succeeded === 0) {
        throw new Error('Nie udało się usunąć żadnej fiszki');
      }

      return { succeeded, failed, total: ids.length };
    },
    onSuccess: () => {
      // Invalidate flashcards list to refetch
      queryClient.invalidateQueries({ queryKey: flashcardsQueryKeys.all });
    },
  });
}
