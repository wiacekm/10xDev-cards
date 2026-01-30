/**
 * Validation schemas for Deck API endpoints and forms
 *
 * Defines Zod schemas for validating request bodies
 * used in the deck-related endpoints and UI forms.
 */

import { z } from "zod";

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Maximum allowed length for deck name
 */
export const MAX_DECK_NAME_LENGTH = 100;

/**
 * Maximum allowed length for deck description
 */
export const MAX_DECK_DESCRIPTION_LENGTH = 500;

// ============================================================================
// BASE SCHEMAS
// ============================================================================

/**
 * Schema for deck name field
 */
const deckNameSchema = z
  .string({ required_error: "Nazwa jest wymagana" })
  .trim()
  .min(1, "Nazwa jest wymagana")
  .max(MAX_DECK_NAME_LENGTH, `Nazwa może mieć maksymalnie ${MAX_DECK_NAME_LENGTH} znaków`);

/**
 * Schema for deck description field (optional)
 */
const deckDescriptionSchema = z
  .string()
  .max(MAX_DECK_DESCRIPTION_LENGTH, `Opis może mieć maksymalnie ${MAX_DECK_DESCRIPTION_LENGTH} znaków`)
  .optional()
  .transform((val) => val?.trim() || undefined);

/**
 * Schema for deck filter (dynamic decks)
 */
const deckFilterSchema = z.object({
  tag_ids: z
    .array(z.string().uuid("Nieprawidłowy format ID tagu"))
    .min(1, "Wybierz co najmniej jeden tag"),
});

// ============================================================================
// POST /api/decks - Create Deck (Form Schema)
// ============================================================================

/**
 * Schema for manual deck creation form
 */
const createManualDeckSchema = z.object({
  name: deckNameSchema,
  description: deckDescriptionSchema,
  type: z.literal("manual"),
});

/**
 * Schema for dynamic deck creation form
 */
const createDynamicDeckSchema = z.object({
  name: deckNameSchema,
  description: deckDescriptionSchema,
  type: z.literal("dynamic"),
  filter: deckFilterSchema,
});

/**
 * Discriminated union schema for deck creation form
 * Validates based on deck type (manual or dynamic)
 */
export const CreateDeckFormSchema = z.discriminatedUnion("type", [
  createManualDeckSchema,
  createDynamicDeckSchema,
]);

/**
 * Inferred type for deck creation form data
 */
export type CreateDeckFormData = z.infer<typeof CreateDeckFormSchema>;

// ============================================================================
// PATCH /api/decks/:id - Update Deck (Form Schema)
// ============================================================================

/**
 * Schema for deck update form
 * All fields are optional, but at least one must be provided
 */
export const UpdateDeckFormSchema = z
  .object({
    name: deckNameSchema.optional(),
    description: deckDescriptionSchema,
    filter: deckFilterSchema.optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined || data.filter !== undefined,
    {
      message: "At least one field must be provided",
    }
  );

/**
 * Inferred type for deck update form data
 */
export type UpdateDeckFormData = z.infer<typeof UpdateDeckFormSchema>;

// ============================================================================
// GET /api/decks - Query Parameters Schema
// ============================================================================

/**
 * Valid deck types
 */
export const deckTypeSchema = z.enum(["manual", "dynamic"]);

/**
 * Schema for GET /api/decks query parameters
 */
export const GetDecksQuerySchema = z.object({
  include_archived: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((val) => val === "true"),

  type: deckTypeSchema.optional(),
});

/**
 * Inferred type for GET /api/decks query parameters
 */
export type GetDecksQuery = z.infer<typeof GetDecksQuerySchema>;

// ============================================================================
// PATH PARAMETER SCHEMAS
// ============================================================================

/**
 * Schema for deck ID path parameter
 */
export const DeckIdParamsSchema = z.object({
  id: z.string().uuid("Nieprawidłowy format ID talii"),
});

/**
 * Inferred type for deck ID path parameter
 */
export type DeckIdParams = z.infer<typeof DeckIdParamsSchema>;

// ============================================================================
// POST /api/decks/:id/cards - Add Cards to Deck (Request Body Schema)
// ============================================================================

/**
 * Maximum number of cards that can be added in a single request
 */
export const MAX_CARDS_PER_REQUEST = 100;

/**
 * Schema for adding cards to a deck
 * Validates the request body for POST /api/decks/:id/cards
 */
export const AddCardsToDeckSchema = z.object({
  card_ids: z
    .array(z.string().uuid("Każde ID karty musi być prawidłowym UUID"))
    .min(1, "Wymagane jest co najmniej jedno ID karty")
    .max(MAX_CARDS_PER_REQUEST, `Maksymalnie ${MAX_CARDS_PER_REQUEST} kart można dodać jednocześnie`)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      { message: "Duplikaty ID kart nie są dozwolone" }
    ),
});

/**
 * Inferred type for add cards to deck request body
 */
export type AddCardsToDeckData = z.infer<typeof AddCardsToDeckSchema>;
