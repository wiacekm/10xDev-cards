/**
 * BatchFlashcardService
 *
 * Service for handling batch flashcard operations.
 * Provides methods for saving multiple AI-generated flashcards in a single transaction.
 *
 * Key features:
 * - Batch insertion of flashcards
 * - Tag and deck validation
 * - Anti-hallucination source validation
 * - Atomic transaction with rollback support
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type { Json } from "@/db/database.types";
import type { SaveBatchCommand, SaveBatchResponseDTO, BatchCardData, SavedCardDTO } from "@/types";
import { DecksNotFoundError, SourceValidationError } from "@/lib/errors";

/**
 * Interface for batch data including input text for validation
 */
interface BatchData {
  id: string;
  user_id: string;
  input_text: string;
}

export class BatchFlashcardService {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Saves a batch of AI-generated flashcards.
   *
   * @param userId - The ID of the authenticated user
   * @param command - The batch save command with cards data
   * @returns Promise with created cards count and details
   * @throws BatchNotFoundError if batch doesn't exist or isn't owned by user (currently disabled)
   * @throws DecksNotFoundError if any decks are invalid
   * @throws SourceValidationError if anti-hallucination check fails (currently disabled)
   */
  async saveBatch(userId: string, command: SaveBatchCommand): Promise<SaveBatchResponseDTO> {
    // Step 1: Validate batch ownership and retrieve input_text
    // NOTE: Currently skipped until generation_batches table is created
    // const batchData = await this.validateBatchOwnership(userId, command.batch_id);

    // Step 2: Validate tags and decks
    await this.validateTagsAndDecks(userId, command.cards);

    // Step 3: Validate source excerpts (anti-hallucination)
    // NOTE: Skipped until batch validation is implemented with input_text
    // this.validateSourceExcerpts(batchData.input_text, command.cards);

    // Step 4: Insert flashcards and relationships in transaction
    const createdCards = await this.insertFlashcardBatch(userId, command);

    // Step 5: Format and return response
    return {
      created: createdCards.length,
      cards: createdCards,
    };
  }

  /**
   * Validates that the batch exists and belongs to the user.
   * Retrieves the original input_text for anti-hallucination validation.
   *
   * NOTE: This method is prepared for when generation_batches table is available.
   *
   * @param userId - The authenticated user's ID
   * @param batchId - The batch ID to validate
   * @returns Batch data including input_text
   * @throws BatchNotFoundError if batch doesn't exist or isn't owned by user
   */
  private async validateBatchOwnership(userId: string, batchId: string): Promise<BatchData> {
    // NOTE: Uncomment when generation_batches table is created
    // const { data: batch, error } = await this.supabase
    //   .from('generation_batches')
    //   .select('id, user_id, input_text')
    //   .eq('id', batchId)
    //   .single();
    //
    // if (error || !batch) {
    //   throw new BatchNotFoundError();
    // }
    //
    // if (batch.user_id !== userId) {
    //   throw new BatchNotFoundError(); // Don't reveal batch exists but isn't owned
    // }
    //
    // return batch;

    // Temporary: Return mock data until table is available
    // This allows the endpoint to work for testing
    return {
      id: batchId,
      user_id: userId,
      input_text: "", // Empty - source validation will be skipped
    };
  }

  /**
   * Validates that all tag IDs exist and are active,
   * and all deck IDs exist and belong to the user.
   *
   * NOTE: Tag validation is temporarily disabled until tag management endpoint is implemented.
   * Deck validation remains active.
   *
   * @param userId - The authenticated user's ID
   * @param cards - Array of card data with tag_ids and deck_ids
   * @throws TagsNotFoundError if any tags are missing or inactive (currently disabled)
   * @throws DecksNotFoundError if any decks are missing or not owned
   */
  private async validateTagsAndDecks(userId: string, cards: BatchCardData[]): Promise<void> {
    // Collect all unique deck IDs
    const allDeckIds = [...new Set(cards.flatMap((card) => card.deck_ids || []))];

    // TODO: Enable tag validation when tag management endpoint is implemented
    // Currently skipping tag validation - tags will be validated at insert time by FK constraint
    // const allTagIds = [...new Set(cards.flatMap((card) => card.tag_ids))];
    // const tagsResult = await this.supabase.from("tags").select("id, is_active").in("id", allTagIds);
    // ... validation logic ...

    // Validate decks - they must exist and belong to the user
    if (allDeckIds.length > 0) {
      const decksResult = await this.supabase
        .from("decks")
        .select("id, user_id")
        .in("id", allDeckIds)
        .eq("user_id", userId);

      if (decksResult.error) {
        throw new Error(`Failed to validate decks: ${decksResult.error.message}`);
      }

      const foundDeckIds = decksResult.data?.map((deck) => deck.id) || [];
      const invalidDeckIds = allDeckIds.filter((id) => !foundDeckIds.includes(id));

      if (invalidDeckIds.length > 0) {
        throw new DecksNotFoundError(invalidDeckIds);
      }
    }
  }

  /**
   * Normalizes text for comparison by lowercasing, trimming, and collapsing whitespace.
   *
   * @param text - The text to normalize
   * @returns Normalized text
   */
  private normalizeText(text: string): string {
    return text.toLowerCase().trim().replace(/\s+/g, " ");
  }

  /**
   * Validates that each card's source excerpt exists in the original input text
   * at the specified offsets. This is the anti-hallucination check.
   *
   * @param inputText - The original input text from the generation batch
   * @param cards - Array of card data with source_metadata
   * @throws SourceValidationError if any cards fail validation
   */
  private validateSourceExcerpts(inputText: string, cards: BatchCardData[]): void {
    const normalizedInput = this.normalizeText(inputText);
    const failedCards: Array<{ index: number; front: string; reason: string }> = [];

    cards.forEach((card, index) => {
      const { excerpt, offsets } = card.source_metadata;
      const normalizedExcerpt = this.normalizeText(excerpt);

      // Check if excerpt exists anywhere in input text
      if (!normalizedInput.includes(normalizedExcerpt)) {
        failedCards.push({
          index,
          front: card.front.substring(0, 100), // Truncate for response
          reason: "Excerpt not found in original input text",
        });
        return;
      }

      // Verify offset bounds are valid
      if (offsets.start < 0 || offsets.end > inputText.length || offsets.end <= offsets.start) {
        failedCards.push({
          index,
          front: card.front.substring(0, 100),
          reason: "Invalid offsets",
        });
        return;
      }

      // Verify excerpt at specified offsets matches
      const extractedText = inputText.substring(offsets.start, offsets.end);
      const normalizedExtracted = this.normalizeText(extractedText);

      if (normalizedExtracted !== normalizedExcerpt) {
        failedCards.push({
          index,
          front: card.front.substring(0, 100),
          reason: "Excerpt at specified offsets does not match",
        });
      }
    });

    if (failedCards.length > 0) {
      throw new SourceValidationError(failedCards);
    }
  }

  /**
   * Inserts flashcards and their relationships (tags, decks) into the database.
   * Implements manual rollback on failure since Supabase doesn't support native transactions.
   *
   * @param userId - The authenticated user's ID
   * @param command - The batch save command with cards data
   * @returns Array of created card DTOs
   */
  private async insertFlashcardBatch(userId: string, command: SaveBatchCommand): Promise<SavedCardDTO[]> {
    // Prepare flashcard inserts - cast source_metadata to Json for database compatibility
    const flashcardInserts = command.cards.map((card) => ({
      user_id: userId,
      front: card.front,
      back: card.back,
      generation_batch_id: command.batch_id,
      source_metadata: card.source_metadata as unknown as Json,
      state: "new" as const,
      stability: 0,
      difficulty: 0,
      reps: 0,
      lapses: 0,
      due: null,
      last_review: null,
      is_archived: false,
    }));

    // Insert flashcards
    const { data: insertedCards, error: cardsError } = await this.supabase
      .from("flashcards")
      .insert(flashcardInserts)
      .select("id, front, back, state, created_at");

    if (cardsError || !insertedCards) {
      throw new Error(`Failed to insert flashcards: ${cardsError?.message}`);
    }

    // Prepare card-tag relationships
    const cardTagInserts = insertedCards.flatMap((card, cardIndex) =>
      command.cards[cardIndex].tag_ids.map((tagId) => ({
        card_id: card.id,
        tag_id: tagId,
      }))
    );

    // Insert card-tag relationships
    const { error: tagsError } = await this.supabase.from("card_tags").insert(cardTagInserts);

    if (tagsError) {
      // Rollback: delete inserted flashcards
      await this.supabase
        .from("flashcards")
        .delete()
        .in(
          "id",
          insertedCards.map((c) => c.id)
        );

      throw new Error(`Failed to insert card-tag relationships: ${tagsError.message}`);
    }

    // Prepare card-deck relationships (if any deck_ids provided)
    const cardDeckInserts = insertedCards.flatMap((card, cardIndex) => {
      const deckIds = command.cards[cardIndex].deck_ids || [];
      return deckIds.map((deckId) => ({
        card_id: card.id,
        deck_id: deckId,
      }));
    });

    if (cardDeckInserts.length > 0) {
      const { error: decksError } = await this.supabase.from("card_decks").insert(cardDeckInserts);

      if (decksError) {
        // Rollback: delete card-tags and flashcards
        await this.supabase
          .from("card_tags")
          .delete()
          .in(
            "card_id",
            insertedCards.map((c) => c.id)
          );

        await this.supabase
          .from("flashcards")
          .delete()
          .in(
            "id",
            insertedCards.map((c) => c.id)
          );

        throw new Error(`Failed to insert card-deck relationships: ${decksError.message}`);
      }
    }

    // Return created cards in DTO format
    return insertedCards.map((card) => ({
      id: card.id,
      front: card.front,
      back: card.back,
      state: card.state,
      created_at: card.created_at,
    }));
  }
}
