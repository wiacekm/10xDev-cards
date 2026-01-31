/**
 * Unit tests for deck validation schemas
 * Covers CreateDeckFormSchema, UpdateDeckFormSchema, GetDecksQuerySchema,
 * DeckIdParamsSchema, AddCardsToDeckSchema and their branches.
 */

import { describe, it, expect } from "vitest";
import {
  CreateDeckFormSchema,
  UpdateDeckFormSchema,
  GetDecksQuerySchema,
  DeckIdParamsSchema,
  AddCardsToDeckSchema,
  MAX_DECK_NAME_LENGTH,
  MAX_DECK_DESCRIPTION_LENGTH,
  MAX_CARDS_PER_REQUEST,
} from "./deck.validation";

const validUuid = "550e8400-e29b-41d4-a716-446655440000";

describe("deck.validation", () => {
  describe("CreateDeckFormSchema", () => {
    it("accepts valid manual deck with name and description", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "My Deck",
        description: "  Some description  ",
        type: "manual",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBe("Some description");
      }
    });

    it("accepts valid manual deck with undefined description (optional transform)", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "Deck",
        type: "manual",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBeUndefined();
      }
    });

    it("accepts valid manual deck with empty string description (transform to undefined)", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "Deck",
        description: "",
        type: "manual",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBeUndefined();
      }
    });

    it("accepts valid dynamic deck with filter", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "Dynamic",
        description: "Desc",
        type: "dynamic",
        filter: { tag_ids: [validUuid] },
      });
      expect(result.success).toBe(true);
    });

    it("rejects name over max length", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "a".repeat(MAX_DECK_NAME_LENGTH + 1),
        type: "manual",
      });
      expect(result.success).toBe(false);
    });

    it("rejects description over max length", () => {
      const result = CreateDeckFormSchema.safeParse({
        name: "Deck",
        description: "a".repeat(MAX_DECK_DESCRIPTION_LENGTH + 1),
        type: "manual",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("UpdateDeckFormSchema", () => {
    it("accepts update with name only", () => {
      const result = UpdateDeckFormSchema.safeParse({ name: "New Name" });
      expect(result.success).toBe(true);
    });

    it("accepts update with description only (optional transform)", () => {
      const result = UpdateDeckFormSchema.safeParse({ description: "  New desc  " });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBe("New desc");
      }
    });

    it("accepts update with filter only", () => {
      const result = UpdateDeckFormSchema.safeParse({
        filter: { tag_ids: [validUuid] },
      });
      expect(result.success).toBe(true);
    });

    it("rejects when all fields are undefined (refine branch)", () => {
      const result = UpdateDeckFormSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe("GetDecksQuerySchema", () => {
    it("transforms include_archived default to false", () => {
      const result = GetDecksQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.include_archived).toBe(false);
      }
    });

    it("transforms include_archived 'false' to false", () => {
      const result = GetDecksQuerySchema.safeParse({ include_archived: "false" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.include_archived).toBe(false);
      }
    });

    it("transforms include_archived 'true' to true", () => {
      const result = GetDecksQuerySchema.safeParse({ include_archived: "true" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.include_archived).toBe(true);
      }
    });

    it("accepts optional type", () => {
      const result = GetDecksQuerySchema.safeParse({ type: "manual" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.type).toBe("manual");
      }
    });
  });

  describe("DeckIdParamsSchema", () => {
    it("accepts valid UUID", () => {
      const result = DeckIdParamsSchema.safeParse({ id: validUuid });
      expect(result.success).toBe(true);
    });

    it("rejects invalid UUID", () => {
      const result = DeckIdParamsSchema.safeParse({ id: "not-uuid" });
      expect(result.success).toBe(false);
    });
  });

  describe("AddCardsToDeckSchema", () => {
    it("accepts valid array of unique card ids", () => {
      const result = AddCardsToDeckSchema.safeParse({
        card_ids: [validUuid, "6ba7b810-9dad-11d1-80b4-00c04fd430c8"],
      });
      expect(result.success).toBe(true);
    });

    it("rejects duplicate card ids (refine branch)", () => {
      const result = AddCardsToDeckSchema.safeParse({
        card_ids: [validUuid, validUuid],
      });
      expect(result.success).toBe(false);
    });

    it("rejects more than MAX_CARDS_PER_REQUEST", () => {
      const ids = Array.from(
        { length: MAX_CARDS_PER_REQUEST + 1 },
        (_, i) => `550e8400-e29b-41d4-a716-${(i + 1).toString(16).padStart(12, "0")}`
      );
      const result = AddCardsToDeckSchema.safeParse({ card_ids: ids });
      expect(result.success).toBe(false);
    });

    it("rejects empty array", () => {
      const result = AddCardsToDeckSchema.safeParse({ card_ids: [] });
      expect(result.success).toBe(false);
    });
  });
});
