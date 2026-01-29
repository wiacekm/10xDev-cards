/**
 * Zod validation schemas for the Generate Flashcards view
 */

import { z } from 'zod';
import { FORM_CONSTRAINTS } from './types';

/**
 * Schema for generation form data validation
 */
export const GenerationFormSchema = z.object({
  inputText: z
    .string()
    .min(
      FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH,
      `Minimum ${FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH} characters required`
    )
    .max(
      FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH,
      `Maximum ${FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH.toLocaleString()} characters allowed`
    ),
  language: z.string().min(1, 'Language is required'),
  count: z
    .number()
    .int()
    .min(FORM_CONSTRAINTS.COUNT_MIN, `At least ${FORM_CONSTRAINTS.COUNT_MIN} flashcard required`)
    .max(FORM_CONSTRAINTS.COUNT_MAX, `Maximum ${FORM_CONSTRAINTS.COUNT_MAX} flashcards`),
  selectedTagIds: z.array(z.string().uuid()),
});

/**
 * Schema for validating edited card content
 */
export const EditedCardSchema = z.object({
  editedFront: z.string().min(1, 'Front cannot be empty'),
  editedBack: z.string().min(1, 'Back cannot be empty'),
});

/**
 * Type inferred from GenerationFormSchema
 */
export type GenerationFormSchemaType = z.infer<typeof GenerationFormSchema>;

/**
 * Type inferred from EditedCardSchema
 */
export type EditedCardSchemaType = z.infer<typeof EditedCardSchema>;

/**
 * Validates a single field from the generation form
 * Returns error message or null if valid
 */
export function validateFormField(
  field: keyof GenerationFormSchemaType,
  value: unknown
): string | null {
  const partialSchema = GenerationFormSchema.shape[field];
  const result = partialSchema.safeParse(value);
  
  if (result.success) {
    return null;
  }
  
  return result.error.errors[0]?.message ?? 'Invalid value';
}

/**
 * Validates the entire generation form
 * Returns object with field errors or null if all valid
 */
export function validateGenerationForm(
  data: unknown
): Record<string, string> | null {
  const result = GenerationFormSchema.safeParse(data);
  
  if (result.success) {
    return null;
  }
  
  const errors: Record<string, string> = {};
  for (const error of result.error.errors) {
    const path = error.path[0];
    if (typeof path === 'string') {
      errors[path] = error.message;
    }
  }
  
  return Object.keys(errors).length > 0 ? errors : null;
}

/**
 * Validates edited card content
 * Returns validation errors object
 */
export function validateEditedCard(front: string, back: string): {
  front?: string;
  back?: string;
} {
  const errors: { front?: string; back?: string } = {};
  
  const trimmedFront = front.trim();
  const trimmedBack = back.trim();
  
  if (trimmedFront.length === 0) {
    errors.front = 'Front cannot be empty';
  }
  
  if (trimmedBack.length === 0) {
    errors.back = 'Back cannot be empty';
  }
  
  return errors;
}
