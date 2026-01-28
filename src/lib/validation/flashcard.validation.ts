/**
 * Validation schemas for Flashcard API endpoints
 *
 * Defines Zod schemas for validating request bodies
 * used in the POST /api/flashcards endpoint.
 */

import { z } from "zod";

// ============================================================================
// POST /api/flashcards - Create Flashcard
// ============================================================================

/**
 * Schema for POST /api/flashcards request body.
 *
 * Validates and transforms flashcard creation data:
 * - front: required, non-empty string (trimmed)
 * - back: required, non-empty string (trimmed)
 * - tag_ids: optional array of valid UUID v4 strings
 * - deck_ids: optional array of valid UUID v4 strings
 */
export const CreateFlashcardSchema = z.object({
  front: z
    .string({ required_error: "Front content is required" })
    .trim()
    .min(1, "Front content cannot be empty"),
  back: z
    .string({ required_error: "Back content is required" })
    .trim()
    .min(1, "Back content cannot be empty"),
  tag_ids: z
    .array(z.string().uuid("Invalid tag ID format"))
    .optional()
    .default([]),
  deck_ids: z
    .array(z.string().uuid("Invalid deck ID format"))
    .optional()
    .default([]),
});

/**
 * Inferred type for POST /api/flashcards request body after validation.
 * Used throughout the application for type-safe request handling.
 */
export type CreateFlashcardInput = z.infer<typeof CreateFlashcardSchema>;

// ============================================================================
// GET /api/flashcards/:id - Get Single Flashcard
// ============================================================================

/**
 * Schema for GET /api/flashcards/:id path parameters.
 *
 * Validates the flashcard ID path parameter:
 * - id: required, valid UUID v4 format
 */
export const GetFlashcardParamsSchema = z.object({
  id: z.string().uuid("Invalid flashcard ID format"),
});

/**
 * Inferred type for GET /api/flashcards/:id path parameters.
 */
export type GetFlashcardParams = z.infer<typeof GetFlashcardParamsSchema>;

// ============================================================================
// DELETE /api/flashcards/:id - Archive Flashcard
// ============================================================================

/**
 * Schema for DELETE /api/flashcards/:id path parameters.
 *
 * Validates the flashcard ID path parameter:
 * - id: required, valid UUID v4 format
 */
export const DeleteFlashcardParamsSchema = z.object({
  id: z.string().uuid("Invalid flashcard ID format"),
});

/**
 * Inferred type for DELETE /api/flashcards/:id path parameters.
 */
export type DeleteFlashcardParams = z.infer<typeof DeleteFlashcardParamsSchema>;

// ============================================================================
// PUT /api/flashcards/:id - Update Flashcard
// ============================================================================

/**
 * Maximum allowed length for front and back content.
 */
const MAX_CONTENT_LENGTH = 5000;

/**
 * Regex pattern to detect HTML tags in content.
 * Used for security validation (HTML is not allowed in Markdown content).
 */
const HTML_TAG_PATTERN = /<[^>]*>/;

/**
 * Custom validation to check for HTML tags in content.
 * Returns false if HTML tags are found, true otherwise.
 */
function containsNoHtmlTags(value: string): boolean {
  return !HTML_TAG_PATTERN.test(value);
}

/**
 * Schema for PUT /api/flashcards/:id request body.
 *
 * Validates and transforms flashcard update data:
 * - front: optional, non-empty string (1-5000 chars), no HTML tags
 * - back: optional, non-empty string (1-5000 chars), no HTML tags
 * - tag_ids: optional array of valid UUID v4 strings (empty array removes all tags)
 *
 * At least one field must be provided.
 */
export const UpdateFlashcardSchema = z
  .object({
    front: z
      .string()
      .trim()
      .min(1, "Front content cannot be empty")
      .max(MAX_CONTENT_LENGTH, `Front content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
      .refine(containsNoHtmlTags, "HTML tags are not allowed in front content")
      .optional(),
    back: z
      .string()
      .trim()
      .min(1, "Back content cannot be empty")
      .max(MAX_CONTENT_LENGTH, `Back content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
      .refine(containsNoHtmlTags, "HTML tags are not allowed in back content")
      .optional(),
    tag_ids: z.array(z.string().uuid("Invalid tag ID format")).optional(),
  })
  .refine((data) => data.front !== undefined || data.back !== undefined || data.tag_ids !== undefined, {
    message: "At least one field (front, back, or tag_ids) must be provided",
  });

/**
 * Inferred type for PUT /api/flashcards/:id request body after validation.
 * Used throughout the application for type-safe request handling.
 */
export type UpdateFlashcardInput = z.infer<typeof UpdateFlashcardSchema>;
