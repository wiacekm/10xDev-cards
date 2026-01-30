/**
 * Validation schemas for Flashcard Detail View
 *
 * Defines Zod schemas for validating flashcard form data
 * used in the detail/edit view.
 */

import { z } from 'zod';

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Maximum allowed length for front and back content.
 */
export const MAX_CONTENT_LENGTH = 5000;

/**
 * Minimum required length for front and back content.
 */
export const MIN_CONTENT_LENGTH = 1;

/**
 * Regex pattern to detect HTML tags in content.
 * Used for security validation (HTML is not allowed in Markdown content).
 */
const HTML_TAG_PATTERN = /<[^>]*>/;

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Custom validation to check for HTML tags in content.
 * Returns false if HTML tags are found, true otherwise.
 */
function containsNoHtmlTags(value: string): boolean {
  return !HTML_TAG_PATTERN.test(value);
}

// ============================================================================
// FORM VALIDATION SCHEMA
// ============================================================================

/**
 * Schema for flashcard form validation in the detail view.
 *
 * Validates and transforms flashcard form data:
 * - front: required, non-empty string (1-5000 chars), no HTML tags
 * - back: required, non-empty string (1-5000 chars), no HTML tags
 * - tag_ids: array of valid UUID v4 strings
 * - deck_ids: array of valid UUID v4 strings
 */
export const FlashcardFormSchema = z.object({
  front: z
    .string({ required_error: 'Front content is required' })
    .trim()
    .min(MIN_CONTENT_LENGTH, 'Front content cannot be empty')
    .max(MAX_CONTENT_LENGTH, `Front content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
    .refine(containsNoHtmlTags, 'HTML tags are not allowed in front content'),

  back: z
    .string({ required_error: 'Back content is required' })
    .trim()
    .min(MIN_CONTENT_LENGTH, 'Back content cannot be empty')
    .max(MAX_CONTENT_LENGTH, `Back content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
    .refine(containsNoHtmlTags, 'HTML tags are not allowed in back content'),

  tag_ids: z.array(z.string().uuid('Invalid tag ID format')),

  deck_ids: z.array(z.string().uuid('Invalid deck ID format')),
});

/**
 * Inferred type for flashcard form after validation.
 */
export type FlashcardFormInput = z.infer<typeof FlashcardFormSchema>;

// ============================================================================
// SINGLE FIELD VALIDATION SCHEMAS
// ============================================================================

/**
 * Schema for validating front content only.
 * Used for real-time validation during editing.
 */
export const FlashcardFrontSchema = z
  .string()
  .trim()
  .min(MIN_CONTENT_LENGTH, 'Front content cannot be empty')
  .max(MAX_CONTENT_LENGTH, `Front content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
  .refine(containsNoHtmlTags, 'HTML tags are not allowed in front content');

/**
 * Schema for validating back content only.
 * Used for real-time validation during editing.
 */
export const FlashcardBackSchema = z
  .string()
  .trim()
  .min(MIN_CONTENT_LENGTH, 'Back content cannot be empty')
  .max(MAX_CONTENT_LENGTH, `Back content cannot exceed ${MAX_CONTENT_LENGTH} characters`)
  .refine(containsNoHtmlTags, 'HTML tags are not allowed in back content');

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validates the front field and returns error message if invalid.
 */
export function validateFront(value: string): string | undefined {
  const result = FlashcardFrontSchema.safeParse(value);
  if (!result.success) {
    return result.error.issues[0]?.message;
  }
  return undefined;
}

/**
 * Validates the back field and returns error message if invalid.
 */
export function validateBack(value: string): string | undefined {
  const result = FlashcardBackSchema.safeParse(value);
  if (!result.success) {
    return result.error.issues[0]?.message;
  }
  return undefined;
}

/**
 * Validates the entire form and returns all errors.
 */
export function validateFlashcardForm(
  data: unknown
): { success: true; data: FlashcardFormInput } | { success: false; errors: Record<string, string> } {
  const result = FlashcardFormSchema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path[0];
    if (typeof path === 'string' && !errors[path]) {
      errors[path] = issue.message;
    }
  }

  return { success: false, errors };
}
