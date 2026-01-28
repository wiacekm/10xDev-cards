/**
 * FlashcardService
 *
 * Service for handling flashcard-related database operations.
 * Provides methods for creating flashcards with optional tag and deck associations.
 *
 * Key features:
 * - Create flashcard with FSRS default values
 * - Validate tag and deck references
 * - Manage many-to-many relationships (card_tags, card_decks)
 * - Consistent data transformation to DTOs
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type { CreateFlashcardCommand, CreateFlashcardResponseDTO, TagReference, CardState } from "@/types";
import { TagsNotFoundError, DecksNotFoundError, TransactionError } from "@/lib/errors";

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
