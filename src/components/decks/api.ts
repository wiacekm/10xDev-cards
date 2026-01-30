/**
 * API client functions for Decks management
 *
 * Provides typed functions for all deck-related API endpoints.
 */

import type {
  DecksListResponseDTO,
  DeckDetailDTO,
  CreateDeckCommand,
  UpdateDeckCommand,
  SuccessResponse,
  TagDTO,
} from '../../types';
import type { DecksFilterState } from './types';

// ============================================================================
// API ERROR HANDLING
// ============================================================================

/**
 * Custom error class for API errors with status code
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Parse error response from API
 */
async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data = await response.json();
    return new ApiError(
      data.error?.message || 'An unexpected error occurred',
      response.status,
      data.error?.code,
      data.error?.details
    );
  } catch {
    return new ApiError(
      `HTTP ${response.status}: ${response.statusText}`,
      response.status
    );
  }
}

// ============================================================================
// DECKS API
// ============================================================================

/**
 * Fetch all decks with optional filters
 *
 * @param filters - Filter state for the request
 * @returns Promise with decks list response
 */
export async function fetchDecks(filters: DecksFilterState): Promise<DecksListResponseDTO> {
  const params = new URLSearchParams();

  if (filters.include_archived) {
    params.set('include_archived', 'true');
  }

  if (filters.type !== 'all') {
    params.set('type', filters.type);
  }

  const queryString = params.toString();
  const url = queryString ? `/api/decks?${queryString}` : '/api/decks';

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Fetch a single deck by ID
 *
 * @param id - Deck UUID
 * @returns Promise with deck detail
 */
export async function fetchDeck(id: string): Promise<DeckDetailDTO> {
  const response = await fetch(`/api/decks/${id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Create a new deck
 *
 * @param data - Deck creation command
 * @returns Promise with created deck detail
 */
export async function createDeck(data: CreateDeckCommand): Promise<DeckDetailDTO> {
  const response = await fetch('/api/decks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Update an existing deck
 *
 * @param id - Deck UUID
 * @param data - Deck update command
 * @returns Promise with updated deck detail
 */
export async function updateDeck(id: string, data: UpdateDeckCommand): Promise<DeckDetailDTO> {
  const response = await fetch(`/api/decks/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Delete (archive) a deck
 *
 * @param id - Deck UUID
 * @returns Promise with success response
 */
export async function deleteDeck(id: string): Promise<SuccessResponse> {
  const response = await fetch(`/api/decks/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

// ============================================================================
// TAGS API
// ============================================================================

/**
 * Fetch all available tags
 *
 * @returns Promise with tags list
 */
export async function fetchTags(): Promise<TagDTO[]> {
  const response = await fetch('/api/tags', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return data.tags;
}

// ============================================================================
// DYNAMIC DECK COUNT API
// ============================================================================

/**
 * Fetch count of flashcards matching tag filters
 * Used for live preview when creating/editing dynamic decks
 *
 * @param tagIds - Array of tag UUIDs to filter by
 * @returns Promise with count of matching cards
 */
export async function fetchDynamicDeckCount(tagIds: string[]): Promise<number> {
  if (tagIds.length === 0) {
    return 0;
  }

  const params = new URLSearchParams({
    tags: tagIds.join(','),
    limit: '1', // We only need the count, not the data
  });

  const response = await fetch(`/api/flashcards?${params}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return data.pagination?.total ?? 0;
}
