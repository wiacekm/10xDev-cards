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
