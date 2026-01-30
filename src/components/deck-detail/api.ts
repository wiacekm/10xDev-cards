/**
 * API client functions for Deck Detail view
 *
 * Provides typed functions for deck detail related API endpoints.
 */

import type {
  DeckDetailDTO,
  FlashcardListItemDTO,
  PaginatedResponse,
  UpdateDeckCommand,
  AddCardsToDeckCommand,
  AddCardsToDeckResponseDTO,
  RemoveCardFromDeckResponseDTO,
  TagDTO,
  TagsListResponseDTO,
} from "../../types";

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
    this.name = "ApiError";
  }
}

/**
 * Parse error response from API
 */
async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data = await response.json();
    return new ApiError(
      data.error?.message || "Wystąpił nieoczekiwany błąd",
      response.status,
      data.error?.code,
      data.error?.details
    );
  } catch {
    return new ApiError(`HTTP ${response.status}: ${response.statusText}`, response.status);
  }
}

/**
 * Handle common HTTP errors
 */
function handleCommonErrors(response: Response): void {
  if (response.status === 401) {
    window.location.href = "/login";
  }
}

// ============================================================================
// DECK API
// ============================================================================

/**
 * Fetch deck details by ID
 *
 * @param id - Deck UUID
 * @returns Promise with deck detail
 */
export async function fetchDeckDetail(id: string): Promise<DeckDetailDTO> {
  const response = await fetch(`/api/decks/${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Update deck details
 *
 * @param id - Deck UUID
 * @param data - Update command
 * @returns Promise with updated deck detail
 */
export async function updateDeck(id: string, data: UpdateDeckCommand): Promise<DeckDetailDTO> {
  const response = await fetch(`/api/decks/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

// ============================================================================
// DECK CARDS API
// ============================================================================

/**
 * Fetch flashcards in a deck
 *
 * @param deckId - Deck UUID
 * @param limit - Maximum number of cards to fetch
 * @returns Promise with paginated flashcards
 */
export async function fetchDeckCards(
  deckId: string,
  limit = 100
): Promise<PaginatedResponse<FlashcardListItemDTO>> {
  const params = new URLSearchParams({
    deck_id: deckId,
    limit: limit.toString(),
  });

  const response = await fetch(`/api/flashcards?${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Search flashcards for adding to deck
 *
 * @param query - Search query string
 * @param limit - Maximum number of results
 * @returns Promise with paginated flashcards
 */
export async function searchFlashcards(
  query: string,
  limit = 20
): Promise<PaginatedResponse<FlashcardListItemDTO>> {
  const params = new URLSearchParams({
    q: query,
    limit: limit.toString(),
  });

  const response = await fetch(`/api/flashcards?${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Add cards to a manual deck
 *
 * @param deckId - Deck UUID
 * @param cardIds - Array of card UUIDs to add
 * @returns Promise with add response
 */
export async function addCardsToDeck(
  deckId: string,
  cardIds: string[]
): Promise<AddCardsToDeckResponseDTO> {
  const command: AddCardsToDeckCommand = { card_ids: cardIds };

  const response = await fetch(`/api/decks/${deckId}/cards`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

/**
 * Remove a card from a manual deck
 *
 * @param deckId - Deck UUID
 * @param cardId - Card UUID to remove
 * @returns Promise with remove response
 */
export async function removeCardFromDeck(
  deckId: string,
  cardId: string
): Promise<RemoveCardFromDeckResponseDTO> {
  const response = await fetch(`/api/decks/${deckId}/cards/${cardId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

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
  const response = await fetch("/api/tags?is_active=true", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data: TagsListResponseDTO = await response.json();
  return data.tags;
}

// ============================================================================
// DYNAMIC DECK COUNT API
// ============================================================================

/**
 * Fetch count of flashcards matching tag filters
 * Used for live preview when editing dynamic deck filters
 *
 * @param tagIds - Array of tag UUIDs to filter by
 * @returns Promise with count of matching cards
 */
export async function fetchDynamicDeckCount(tagIds: string[]): Promise<number> {
  if (tagIds.length === 0) {
    return 0;
  }

  const params = new URLSearchParams({
    tags: tagIds.join(","),
    limit: "1", // We only need the count, not the data
  });

  const response = await fetch(`/api/flashcards?${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return data.pagination?.total ?? 0;
}

// ============================================================================
// SESSIONS API
// ============================================================================

/**
 * Create a new learning session
 *
 * @param deckId - Deck UUID
 * @returns Promise with session ID
 */
export async function createSession(deckId: string): Promise<{ session_id: string }> {
  const response = await fetch("/api/sessions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ deck_id: deckId }),
  });

  handleCommonErrors(response);

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}
