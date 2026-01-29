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

// ============================================================================
// GET /api/flashcards - List Flashcards with Pagination and Filters
// ============================================================================

/**
 * Valid sort fields for flashcard listing.
 */
const sortFieldSchema = z.enum(["created_at", "updated_at", "due"]);

/**
 * Valid sort directions.
 */
const sortDirectionSchema = z.enum(["asc", "desc"]);

/**
 * Valid card states from FSRS algorithm.
 */
const cardStateSchema = z.enum(["new", "learning", "review", "relearning"]);

/**
 * Validates and transforms comma-separated UUIDs string.
 * Returns an array of trimmed UUID strings.
 *
 * @example "uuid1,uuid2,uuid3" => ["uuid1", "uuid2", "uuid3"]
 */
const commaSeparatedUuidsSchema = z.string().transform((val, ctx) => {
  const ids = val.split(",").map((id) => id.trim()).filter((id) => id.length > 0);

  if (ids.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "At least one valid UUID is required",
    });
    return z.NEVER;
  }

  for (const id of ids) {
    const uuidResult = z.string().uuid().safeParse(id);
    if (!uuidResult.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid UUID format: ${id}`,
      });
      return z.NEVER;
    }
  }

  return ids;
});

/**
 * Schema for GET /api/flashcards query parameters.
 *
 * Validates and transforms query parameters for flashcard listing:
 * - page: Page number (1-indexed), defaults to 1
 * - limit: Items per page (1-100), defaults to 20
 * - q: Search query for front field (max 500 chars)
 * - tags: Comma-separated tag UUIDs for filtering (OR logic)
 * - deck_id: Filter by specific deck UUID
 * - state: Filter by FSRS card state
 * - archived: Include archived cards (defaults to false)
 * - sort: Sort field and direction (format: field:direction)
 */
export const GetFlashcardsQuerySchema = z.object({
  page: z.coerce
    .number({ invalid_type_error: "Page must be a number" })
    .int("Page must be an integer")
    .min(1, "Page must be at least 1")
    .default(1),

  limit: z.coerce
    .number({ invalid_type_error: "Limit must be a number" })
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(100, "Limit cannot exceed 100")
    .default(20),

  q: z
    .string()
    .max(500, "Search query cannot exceed 500 characters")
    .optional(),

  tags: commaSeparatedUuidsSchema.optional(),

  deck_id: z
    .string()
    .uuid("Invalid deck ID format")
    .optional(),

  state: cardStateSchema.optional(),

  archived: z
    .enum(["true", "false"], {
      errorMap: () => ({ message: "Archived must be 'true' or 'false'" }),
    })
    .default("false")
    .transform((val) => val === "true"),

  sort: z
    .string()
    .regex(
      /^(created_at|updated_at|due):(asc|desc)$/,
      "Invalid sort format. Expected: field:direction (e.g., created_at:desc)"
    )
    .default("created_at:desc"),
});

/**
 * Inferred type for GET /api/flashcards query parameters after validation.
 */
export type GetFlashcardsQuery = z.infer<typeof GetFlashcardsQuerySchema>;

/**
 * Internal type for parsed sort parameters.
 */
export type SortField = z.infer<typeof sortFieldSchema>;
export type SortDirection = z.infer<typeof sortDirectionSchema>;

// ============================================================================
// POST /api/flashcards/generate - AI Flashcard Generation
// ============================================================================

/**
 * Supported language codes for flashcard generation.
 * Uses ISO 639-1 codes.
 */
const SUPPORTED_LANGUAGES = ["en", "pl", "de", "es", "fr", "it", "pt", "ru", "uk", "ja", "zh", "ko"] as const;

/**
 * Minimum and maximum text length constraints for AI generation.
 */
const MIN_INPUT_TEXT_LENGTH = 10;
const MAX_INPUT_TEXT_LENGTH = 50_000;

/**
 * Minimum and maximum card count constraints.
 */
const MIN_CARD_COUNT = 1;
const MAX_CARD_COUNT = 20;

/**
 * Schema for POST /api/flashcards/generate request body.
 *
 * Validates AI flashcard generation request:
 * - input_text: Source text for flashcard generation (10-50,000 characters)
 * - language: Target language code (ISO 639-1)
 * - count: Number of flashcards to generate (1-20)
 * - available_tag_ids: Array of tag UUIDs that AI can suggest
 */
export const GenerateFlashcardsSchema = z.object({
  input_text: z
    .string({ required_error: "Input text is required" })
    .min(MIN_INPUT_TEXT_LENGTH, `Input text must be at least ${MIN_INPUT_TEXT_LENGTH} characters`)
    .max(MAX_INPUT_TEXT_LENGTH, `Input text cannot exceed ${MAX_INPUT_TEXT_LENGTH} characters`),

  language: z.enum(SUPPORTED_LANGUAGES, {
    errorMap: () => ({
      message: `Language must be one of: ${SUPPORTED_LANGUAGES.join(", ")}`,
    }),
  }),

  count: z
    .number({ required_error: "Count is required", invalid_type_error: "Count must be a number" })
    .int("Count must be an integer")
    .min(MIN_CARD_COUNT, `Count must be at least ${MIN_CARD_COUNT}`)
    .max(MAX_CARD_COUNT, `Count cannot exceed ${MAX_CARD_COUNT}`),

  available_tag_ids: z
    .array(z.string().uuid("Invalid tag ID format"), {
      required_error: "Available tag IDs array is required",
      invalid_type_error: "Available tag IDs must be an array",
    })
    .default([]),
});

/**
 * Inferred type for POST /api/flashcards/generate request body after validation.
 */
export type GenerateFlashcardsInput = z.infer<typeof GenerateFlashcardsSchema>;

/**
 * Supported language type.
 */
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
