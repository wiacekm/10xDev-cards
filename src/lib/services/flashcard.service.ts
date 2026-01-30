/**
 * FlashcardService
 *
 * Service for handling flashcard-related database operations.
 * Provides methods for creating and retrieving flashcards with optional tag and deck associations.
 *
 * Key features:
 * - Create flashcard with FSRS default values
 * - Retrieve flashcard with full details (tags, decks, backup status)
 * - Validate tag and deck references
 * - Manage many-to-many relationships (card_tags, card_decks)
 * - Consistent data transformation to DTOs
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type {
  CreateFlashcardCommand,
  CreateFlashcardResponseDTO,
  FlashcardDetailDTO,
  FlashcardListItemDTO,
  TagReference,
  DeckReference,
  CardState,
  SourceMetadata,
  UpdateFlashcardCommand,
  PaginatedResponse,
  PaginationMeta,
} from "@/types";
import type { SortField, SortDirection } from "@/lib/validation/flashcard.validation";
import { TagsNotFoundError, DecksNotFoundError, TransactionError, FlashcardNotFoundError } from "@/lib/errors";

/**
 * Validates that all provided tag IDs exist and are active.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param tagIds - Array of tag UUIDs to validate
 * @throws TagsNotFoundError if any tag ID is invalid or inactive
 */
async function validateTags(supabase: SupabaseClient, tagIds: string[]): Promise<void> {
  if (tagIds.length === 0) {
    return;
  }

  const { data: validTags, error } = await supabase.from("tags").select("id").in("id", tagIds).eq("is_active", true);

  if (error) {
    throw new Error(`Tag validation failed: ${error.message}`);
  }

  if (!validTags || validTags.length !== tagIds.length) {
    const validIds = validTags?.map((t) => t.id) ?? [];
    const invalidIds = tagIds.filter((id) => !validIds.includes(id));
    throw new TagsNotFoundError(invalidIds);
  }
}

/**
 * Validates that all provided deck IDs exist, belong to the user, and are not archived.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param deckIds - Array of deck UUIDs to validate
 * @param userId - The authenticated user's ID
 * @throws DecksNotFoundError if any deck ID is invalid, not owned by user, or archived
 */
async function validateDecks(supabase: SupabaseClient, deckIds: string[], userId: string): Promise<void> {
  if (deckIds.length === 0) {
    return;
  }

  const { data: validDecks, error } = await supabase
    .from("decks")
    .select("id")
    .in("id", deckIds)
    .eq("user_id", userId)
    .eq("is_archived", false);

  if (error) {
    throw new Error(`Deck validation failed: ${error.message}`);
  }

  if (!validDecks || validDecks.length !== deckIds.length) {
    const validIds = validDecks?.map((d) => d.id) ?? [];
    const invalidIds = deckIds.filter((id) => !validIds.includes(id));
    throw new DecksNotFoundError(invalidIds);
  }
}

/**
 * Fetches tag details for the created flashcard.
 *
 * @param supabase - The Supabase client instance
 * @param cardId - The flashcard ID to fetch tags for
 * @returns Array of TagReference objects
 */
async function fetchTagReferences(supabase: SupabaseClient, cardId: string): Promise<TagReference[]> {
  const { data, error } = await supabase.from("card_tags").select("tags(id, name)").eq("card_id", cardId);

  if (error) {
    throw new Error(`Failed to fetch tag details: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return [];
  }

  // Transform the nested structure to TagReference array
  return data
    .filter((item) => item.tags !== null)
    .map((item) => ({
      id: (item.tags as { id: string; name: string }).id,
      name: (item.tags as { id: string; name: string }).name,
    }));
}

/**
 * Creates a new flashcard with optional tag and deck associations.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param userId - The authenticated user's ID
 * @param command - The flashcard creation command
 * @returns Promise with the created CreateFlashcardResponseDTO
 * @throws TagsNotFoundError if any tag ID is invalid or inactive
 * @throws DecksNotFoundError if any deck ID is invalid or not owned by user
 * @throws TransactionError if database operation fails
 */
export async function createFlashcard(
  supabase: SupabaseClient,
  userId: string,
  command: CreateFlashcardCommand
): Promise<CreateFlashcardResponseDTO> {
  const tagIds = command.tag_ids ?? [];
  const deckIds = command.deck_ids ?? [];

  // Step 1: Validate tags if provided
  await validateTags(supabase, tagIds);

  // Step 2: Validate decks if provided
  await validateDecks(supabase, deckIds, userId);

  // Step 3: Insert flashcard with FSRS default values
  const { data: flashcard, error: insertError } = await supabase
    .from("flashcards")
    .insert({
      user_id: userId,
      front: command.front,
      back: command.back,
      generation_batch_id: null,
      source_metadata: null,
      is_archived: false,
      // FSRS default values for new cards
      state: "new" as CardState,
      stability: 0,
      difficulty: 0,
      reps: 0,
      lapses: 0,
      due: null,
      last_review: null,
    })
    .select()
    .single();

  if (insertError || !flashcard) {
    throw new TransactionError(`Failed to create flashcard: ${insertError?.message ?? "Unknown error"}`, insertError);
  }

  try {
    // Step 4: Insert tag associations (bulk insert)
    if (tagIds.length > 0) {
      const tagInserts = tagIds.map((tag_id) => ({
        card_id: flashcard.id,
        tag_id,
      }));

      const { error: tagInsertError } = await supabase.from("card_tags").insert(tagInserts);

      if (tagInsertError) {
        throw new TransactionError(`Failed to associate tags: ${tagInsertError.message}`, tagInsertError);
      }
    }

    // Step 5: Insert deck associations (bulk insert)
    if (deckIds.length > 0) {
      const deckInserts = deckIds.map((deck_id) => ({
        card_id: flashcard.id,
        deck_id,
      }));

      const { error: deckInsertError } = await supabase.from("card_decks").insert(deckInserts);

      if (deckInsertError) {
        throw new TransactionError(`Failed to add flashcard to decks: ${deckInsertError.message}`, deckInsertError);
      }
    }

    // Step 6: Fetch tag details for response
    const tags = await fetchTagReferences(supabase, flashcard.id);

    // Step 7: Format and return response
    const response: CreateFlashcardResponseDTO = {
      id: flashcard.id,
      front: flashcard.front,
      back: flashcard.back,
      tags,
      state: flashcard.state as CardState,
      stability: flashcard.stability,
      difficulty: flashcard.difficulty,
      reps: flashcard.reps,
      lapses: flashcard.lapses,
      due: flashcard.due,
      created_at: flashcard.created_at,
      updated_at: flashcard.updated_at,
    };

    return response;
  } catch (error) {
    // If any step fails after flashcard creation, we should ideally rollback
    // Since Supabase doesn't support client-side transactions easily,
    // we log the error and re-throw
    console.error("[FlashcardService.createFlashcard] Error after flashcard insert:", {
      flashcardId: flashcard.id,
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString(),
    });
    throw error;
  }
}

// ============================================================================
// GET FLASHCARD BY ID
// ============================================================================

/**
 * Type definition for the raw database query result with nested relations.
 * Used internally for type-safe transformation from database row to DTO.
 */
interface FlashcardQueryResult {
  id: string;
  front: string;
  back: string;
  user_id: string;
  source_metadata: SourceMetadata | null;
  generation_batch_id: string | null;
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  card_tags: { tags: { id: string; name: string } | null }[];
  card_decks: { decks: { id: string; name: string } | null }[];
  flashcard_backups: { flashcard_id: string; valid_until: string }[] | null;
}

/**
 * Retrieves a single flashcard by ID with full details.
 *
 * Fetches flashcard data including:
 * - Basic flashcard information (front, back, FSRS state)
 * - Associated tags (via card_tags junction table)
 * - Associated decks (via card_decks junction table)
 * - Backup availability status (checks valid_until expiration)
 *
 * Uses a single optimized query with nested selects for performance.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param userId - The authenticated user's ID for ownership verification
 * @param flashcardId - UUID of the flashcard to retrieve
 * @returns Promise with FlashcardDetailDTO containing full flashcard details
 * @throws FlashcardNotFoundError if flashcard doesn't exist or doesn't belong to user
 *
 * @example
 * ```typescript
 * const flashcard = await getFlashcardById(supabase, userId, "uuid-here");
 * console.log(flashcard.front, flashcard.tags);
 * ```
 */
export async function getFlashcardById(
  supabase: SupabaseClient,
  userId: string,
  flashcardId: string
): Promise<FlashcardDetailDTO> {
  // Fetch flashcard with all related data in a single optimized query
  const { data, error } = await supabase
    .from("flashcards")
    .select(
      `
      *,
      card_tags(
        tags(id, name)
      ),
      card_decks(
        decks(id, name)
      ),
      flashcard_backups(flashcard_id, valid_until)
    `
    )
    .eq("id", flashcardId)
    .eq("user_id", userId)
    .single();

  // Handle not found or error cases
  if (error || !data) {
    throw new FlashcardNotFoundError(flashcardId);
  }

  // Type assertion for the query result
  const flashcard = data as FlashcardQueryResult;

  // Transform card_tags to TagReference array
  // Filter out null tags (in case of orphaned junction records)
  const tags: TagReference[] = (flashcard.card_tags || [])
    .filter((ct): ct is { tags: { id: string; name: string } } => ct.tags !== null)
    .map((ct) => ({
      id: ct.tags.id,
      name: ct.tags.name,
    }));

  // Transform card_decks to DeckReference array
  // Filter out null decks (in case of orphaned junction records)
  const decks: DeckReference[] = (flashcard.card_decks || [])
    .filter((cd): cd is { decks: { id: string; name: string } } => cd.decks !== null)
    .map((cd) => ({
      id: cd.decks.id,
      name: cd.decks.name,
    }));

  // Determine backup availability
  // A backup is valid if it exists and valid_until is in the future
  const backups = flashcard.flashcard_backups || [];
  const hasValidBackup = backups.length > 0 && backups.some((backup) => new Date(backup.valid_until) > new Date());

  // Transform database row to FlashcardDetailDTO
  const flashcardDTO: FlashcardDetailDTO = {
    id: flashcard.id,
    front: flashcard.front,
    back: flashcard.back,
    tags,
    decks,
    source_metadata: flashcard.source_metadata,
    generation_batch_id: flashcard.generation_batch_id,
    state: flashcard.state,
    stability: flashcard.stability,
    difficulty: flashcard.difficulty,
    reps: flashcard.reps,
    lapses: flashcard.lapses,
    due: flashcard.due,
    last_review: flashcard.last_review,
    is_archived: flashcard.is_archived,
    has_backup: hasValidBackup,
    created_at: flashcard.created_at,
    updated_at: flashcard.updated_at,
  };

  return flashcardDTO;
}

// ============================================================================
// UPDATE FLASHCARD
// ============================================================================

/**
 * Validates that the flashcard exists, belongs to the user, and is not archived.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param flashcardId - UUID of the flashcard to validate
 * @param userId - The authenticated user's ID
 * @throws FlashcardNotFoundError if flashcard doesn't exist, doesn't belong to user, or is archived
 */
async function validateFlashcardOwnership(
  supabase: SupabaseClient,
  flashcardId: string,
  userId: string
): Promise<void> {
  const { data, error } = await supabase
    .from("flashcards")
    .select("id")
    .eq("id", flashcardId)
    .eq("user_id", userId)
    .eq("is_archived", false)
    .single();

  if (error || !data) {
    throw new FlashcardNotFoundError(flashcardId);
  }
}

/**
 * Synchronizes tag associations for a flashcard.
 * Deletes all existing tags and inserts new ones.
 *
 * @param supabase - The Supabase client instance
 * @param flashcardId - UUID of the flashcard
 * @param tagIds - Array of tag UUIDs to associate (can be empty to remove all tags)
 * @throws TransactionError if database operation fails
 */
async function syncFlashcardTags(supabase: SupabaseClient, flashcardId: string, tagIds: string[]): Promise<void> {
  // Delete all existing tag associations
  const { error: deleteError } = await supabase.from("card_tags").delete().eq("card_id", flashcardId);

  if (deleteError) {
    throw new TransactionError(`Failed to remove existing tags: ${deleteError.message}`, deleteError);
  }

  // Insert new tags if any provided
  if (tagIds.length > 0) {
    const tagInserts = tagIds.map((tag_id) => ({
      card_id: flashcardId,
      tag_id,
    }));

    const { error: insertError } = await supabase.from("card_tags").insert(tagInserts);

    if (insertError) {
      throw new TransactionError(`Failed to associate tags: ${insertError.message}`, insertError);
    }
  }
}

/**
 * Updates an existing flashcard with optional content and tag changes.
 *
 * Features:
 * - Partial updates (all fields optional, but at least one required)
 * - Automatic backup creation for content changes (via database trigger)
 * - Tag reassignment (replaces all existing tags when tag_ids provided)
 * - Returns full flashcard details after update
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param userId - The authenticated user's ID
 * @param flashcardId - UUID of the flashcard to update
 * @param command - The update command containing fields to modify
 * @returns Promise with the updated FlashcardDetailDTO
 * @throws FlashcardNotFoundError if flashcard doesn't exist or doesn't belong to user
 * @throws TagsNotFoundError if any tag ID is invalid or inactive
 * @throws TransactionError if database operation fails
 *
 * @example
 * ```typescript
 * const updated = await updateFlashcard(supabase, userId, flashcardId, {
 *   front: "Updated question",
 *   tag_ids: ["tag-uuid-1", "tag-uuid-2"]
 * });
 * ```
 */
export async function updateFlashcard(
  supabase: SupabaseClient,
  userId: string,
  flashcardId: string,
  command: UpdateFlashcardCommand
): Promise<FlashcardDetailDTO> {
  // Step 1: Validate flashcard ownership (exists, belongs to user, not archived)
  await validateFlashcardOwnership(supabase, flashcardId, userId);

  // Step 2: Validate tag_ids if provided
  if (command.tag_ids !== undefined && command.tag_ids.length > 0) {
    await validateTags(supabase, command.tag_ids);
  }

  // Step 3: Build update payload (only include provided fields)
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (command.front !== undefined) {
    updatePayload.front = command.front;
  }

  if (command.back !== undefined) {
    updatePayload.back = command.back;
  }

  // Step 4: Update flashcard record
  // Note: Database trigger will automatically create backup if front/back content changes
  // We always update updated_at, even if only tags are changing
  const { error: updateError } = await supabase
    .from("flashcards")
    .update(updatePayload)
    .eq("id", flashcardId)
    .eq("user_id", userId);

  if (updateError) {
    throw new TransactionError(`Failed to update flashcard: ${updateError.message}`, updateError);
  }

  // Step 5: Sync tags if tag_ids provided
  // Empty array removes all tags, array with values replaces existing tags
  if (command.tag_ids !== undefined) {
    await syncFlashcardTags(supabase, flashcardId, command.tag_ids);
  }

  // Step 6: Fetch and return the updated flashcard with full details
  return await getFlashcardById(supabase, userId, flashcardId);
}

// ============================================================================
// LIST FLASHCARDS WITH PAGINATION AND FILTERS
// ============================================================================

/**
 * Query filters for listing flashcards.
 * All filters are applied with AND logic, except tags which use OR logic.
 */
export interface ListFlashcardsFilters {
  userId: string;
  page: number;
  limit: number;
  archived: boolean;
  searchQuery?: string;
  tagIds?: string[];
  deckId?: string;
  state?: CardState;
  sortField: SortField;
  sortDirection: SortDirection;
}

/**
 * Internal type for raw flashcard query result with tags.
 */
interface FlashcardListQueryResult {
  id: string;
  front: string;
  back: string;
  state: CardState;
  due: string | null;
  created_at: string;
  updated_at: string;
  card_tags: { tags: { id: string; name: string } | null }[];
}

/**
 * Lists flashcards with pagination, filtering, searching, and sorting.
 *
 * Features:
 * - Pagination with configurable page size (1-100 items per page)
 * - Search by front field content (case-insensitive, partial match)
 * - Filter by tags (OR logic - cards with any of the specified tags)
 * - Filter by deck (cards in a specific deck)
 * - Filter by FSRS state (new, learning, review, relearning)
 * - Filter by archived status
 * - Sort by created_at, updated_at, or due date (ascending or descending)
 *
 * Uses RLS policies to ensure users can only see their own flashcards.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param filters - Query filters including pagination, search, and sort options
 * @returns Promise with PaginatedResponse containing FlashcardListItemDTO array and pagination metadata
 *
 * @example
 * ```typescript
 * const result = await listFlashcards(supabase, {
 *   userId: "user-uuid",
 *   page: 1,
 *   limit: 20,
 *   archived: false,
 *   searchQuery: "algorithm",
 *   state: "review",
 *   sortField: "due",
 *   sortDirection: "asc"
 * });
 * ```
 */
export async function listFlashcards(
  supabase: SupabaseClient,
  filters: ListFlashcardsFilters
): Promise<PaginatedResponse<FlashcardListItemDTO>> {
  // prettier-ignore
  const { userId, page, limit, archived, searchQuery, tagIds, deckId, state, sortField, sortDirection } = filters;

  // Calculate offset for pagination
  const offset = (page - 1) * limit;

  // ========================================================================
  // Step 1: Build the base query for flashcards with tags
  // ========================================================================
  let query = supabase
    .from("flashcards")
    .select(
      `
      id,
      front,
      back,
      state,
      due,
      created_at,
      updated_at,
      card_tags(
        tags(id, name)
      )
    `,
      { count: "exact" }
    )
    .eq("user_id", userId)
    .eq("is_archived", archived);

  // ========================================================================
  // Step 2: Apply optional filters
  // ========================================================================

  // Search filter (case-insensitive partial match on front field)
  if (searchQuery) {
    query = query.ilike("front", `%${searchQuery}%`);
  }

  // State filter
  if (state) {
    query = query.eq("state", state);
  }

  // ========================================================================
  // Step 3: Apply sorting
  // ========================================================================
  const ascending = sortDirection === "asc";

  // Handle null values in sorting - nulls last for ascending, nulls first for descending
  query = query.order(sortField, {
    ascending,
    nullsFirst: !ascending,
  });

  // ========================================================================
  // Step 4: Apply pagination
  // ========================================================================
  query = query.range(offset, offset + limit - 1);

  // ========================================================================
  // Step 5: Execute the query
  // ========================================================================
  const { data, error, count } = await query;

  if (error) {
    console.error("[FlashcardService.listFlashcards] Database query error:", {
      error: error.message,
      filters: { ...filters, userId: "[REDACTED]" },
      timestamp: new Date().toISOString(),
    });
    throw new Error(`Failed to list flashcards: ${error.message}`);
  }

  // ========================================================================
  // Step 6: Handle deck filtering (requires separate query due to junction table)
  // ========================================================================
  let filteredIds: string[] | null = null;

  if (deckId) {
    const { data: deckCards, error: deckError } = await supabase
      .from("card_decks")
      .select("card_id")
      .eq("deck_id", deckId);

    if (deckError) {
      console.error("[FlashcardService.listFlashcards] Deck filter query error:", {
        error: deckError.message,
        deckId,
        timestamp: new Date().toISOString(),
      });
      throw new Error(`Failed to filter by deck: ${deckError.message}`);
    }

    filteredIds = deckCards?.map((dc) => dc.card_id) ?? [];
  }

  // ========================================================================
  // Step 7: Handle tag filtering (requires separate query due to junction table)
  // ========================================================================
  if (tagIds && tagIds.length > 0) {
    // prettier-ignore
    const { data: tagCards, error: tagError } = await supabase.from("card_tags").select("card_id").in("tag_id", tagIds);

    if (tagError) {
      console.error("[FlashcardService.listFlashcards] Tag filter query error:", {
        error: tagError.message,
        tagIds,
        timestamp: new Date().toISOString(),
      });
      throw new Error(`Failed to filter by tags: ${tagError.message}`);
    }

    const tagCardIds = [...new Set(tagCards?.map((tc) => tc.card_id) ?? [])];

    if (filteredIds !== null) {
      // Intersect with deck filter
      filteredIds = filteredIds.filter((id) => tagCardIds.includes(id));
    } else {
      filteredIds = tagCardIds;
    }
  }

  // ========================================================================
  // Step 8: Apply junction table filters to results
  // ========================================================================
  let filteredData = (data as FlashcardListQueryResult[]) ?? [];
  let totalCount = count ?? 0;

  if (filteredIds !== null) {
    // Filter results by junction table IDs
    const idsToFilter = filteredIds;
    filteredData = filteredData.filter((card) => idsToFilter.includes(card.id));
    totalCount = filteredData.length;

    // Note: For accurate pagination with junction filters, we would need a more complex query
    // This is a simplified implementation that works for smaller datasets
    // For production with large datasets, consider using a database function or raw SQL
  }

  // ========================================================================
  // Step 9: Transform to DTOs
  // ========================================================================
  const flashcards: FlashcardListItemDTO[] = filteredData.map((card) => {
    // Transform card_tags to TagReference array
    const tags: TagReference[] = (card.card_tags || [])
      .filter((ct): ct is { tags: { id: string; name: string } } => ct.tags !== null)
      .map((ct) => ({
        id: ct.tags.id,
        name: ct.tags.name,
      }));

    return {
      id: card.id,
      front: card.front,
      back: card.back,
      tags,
      state: card.state,
      due: card.due,
      created_at: card.created_at,
      updated_at: card.updated_at,
    };
  });

  // ========================================================================
  // Step 10: Calculate pagination metadata
  // ========================================================================
  const totalPages = Math.ceil(totalCount / limit);

  const pagination: PaginationMeta = {
    page,
    limit,
    total: totalCount,
    total_pages: totalPages,
  };

  return {
    data: flashcards,
    pagination,
  };
}

// ============================================================================
// DELETE FLASHCARD (SOFT DELETE)
// ============================================================================

/**
 * Soft deletes a flashcard by setting is_archived to true.
 *
 * Features:
 * - Validates ownership before deletion
 * - Performs soft delete (sets is_archived = true) instead of hard delete
 * - Preserves data for potential recovery
 * - Also removes flashcard from all decks (card_decks associations)
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param userId - The authenticated user's ID
 * @param flashcardId - UUID of the flashcard to delete
 * @returns Promise with success message
 * @throws FlashcardNotFoundError if flashcard doesn't exist or doesn't belong to user
 * @throws TransactionError if database operation fails
 *
 * @example
 * ```typescript
 * await deleteFlashcard(supabase, userId, "flashcard-uuid");
 * ```
 */
export async function deleteFlashcard(
  supabase: SupabaseClient,
  userId: string,
  flashcardId: string
): Promise<{ success: true; message: string }> {
  // Step 1: Check if flashcard exists and belongs to user (including already archived)
  const { data: existingCard, error: fetchError } = await supabase
    .from("flashcards")
    .select("id, is_archived")
    .eq("id", flashcardId)
    .eq("user_id", userId)
    .single();

  if (fetchError || !existingCard) {
    throw new FlashcardNotFoundError(flashcardId);
  }

  // Step 2: If already archived, return success (idempotent operation)
  if (existingCard.is_archived) {
    return {
      success: true,
      message: "Flashcard already deleted",
    };
  }

  // Step 3: Soft delete - set is_archived to true
  const { error: updateError } = await supabase
    .from("flashcards")
    .update({
      is_archived: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", flashcardId)
    .eq("user_id", userId);

  if (updateError) {
    throw new TransactionError(`Failed to delete flashcard: ${updateError.message}`, updateError);
  }

  // Step 4: Remove from all decks (optional cleanup)
  const { error: deckRemoveError } = await supabase
    .from("card_decks")
    .delete()
    .eq("card_id", flashcardId);

  if (deckRemoveError) {
    // Log but don't throw - the main operation succeeded
    console.warn("[FlashcardService.deleteFlashcard] Failed to remove deck associations:", {
      flashcardId,
      error: deckRemoveError.message,
      timestamp: new Date().toISOString(),
    });
  }

  return {
    success: true,
    message: "Flashcard deleted successfully",
  };
}
