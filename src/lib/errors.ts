/**
 * Custom error classes for 10xCards API
 *
 * These error classes provide structured error handling for specific
 * business logic scenarios, enabling consistent error responses.
 */

/**
 * Error thrown when a generation batch is not found or not owned by the user.
 * Returns HTTP 404 to prevent information disclosure about batch existence.
 */
export class BatchNotFoundError extends Error {
  constructor(message = "Generation batch not found") {
    super(message);
    this.name = "BatchNotFoundError";
  }
}

/**
 * Error thrown when one or more tag IDs are not found or inactive.
 * Includes the list of invalid tag IDs for detailed error reporting.
 */
export class TagsNotFoundError extends Error {
  invalidTagIds: string[];

  constructor(invalidTagIds: string[]) {
    super("One or more tags not found or inactive");
    this.name = "TagsNotFoundError";
    this.invalidTagIds = invalidTagIds;
  }
}

/**
 * Error thrown when one or more deck IDs are not found or not owned by the user.
 * Includes the list of invalid deck IDs for detailed error reporting.
 */
export class DecksNotFoundError extends Error {
  invalidDeckIds: string[];

  constructor(invalidDeckIds: string[]) {
    super("One or more decks not found or not owned by you");
    this.name = "DecksNotFoundError";
    this.invalidDeckIds = invalidDeckIds;
  }
}

/**
 * Error thrown when source excerpt validation fails (anti-hallucination check).
 * Includes details about which cards failed validation and why.
 */
export class SourceValidationError extends Error {
  details: {
    failed_cards: {
      index: number;
      front: string;
      reason: string;
    }[];
  };

  constructor(failedCards: { index: number; front: string; reason: string }[]) {
    super("Source excerpt validation failed for one or more cards");
    this.name = "SourceValidationError";
    this.details = { failed_cards: failedCards };
  }
}

/**
 * Error thrown when a database transaction fails.
 * Used for internal error logging while returning a generic error to clients.
 */
export class TransactionError extends Error {
  originalError: unknown;

  constructor(message: string, originalError: unknown) {
    super(message);
    this.name = "TransactionError";
    this.originalError = originalError;
  }
}

/**
 * Error thrown when attempting to create a tag with a name that already exists.
 * Returns HTTP 409 to indicate conflict with existing resource.
 */
export class TagNameExistsError extends Error {
  tagName: string;

  constructor(tagName: string) {
    super("Tag with this name already exists");
    this.name = "TagNameExistsError";
    this.tagName = tagName;
  }
}

/**
 * Error thrown when a flashcard is not found or not owned by the user.
 * Returns HTTP 404 to prevent information disclosure about flashcard existence.
 */
export class FlashcardNotFoundError extends Error {
  flashcardId: string;

  constructor(flashcardId: string) {
    super("Flashcard not found");
    this.name = "FlashcardNotFoundError";
    this.flashcardId = flashcardId;
  }
}

/**
 * Error thrown when a tag is not found.
 * Returns HTTP 404 to prevent information disclosure about tag existence.
 */
export class TagNotFoundError extends Error {
  tagId: string;

  constructor(tagId: string) {
    super("Tag not found");
    this.name = "TagNotFoundError";
    this.tagId = tagId;
  }
}
