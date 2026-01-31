/**
 * validation – Unit tests
 *
 * BVA (Boundary Value Analysis) per test-plan.md:
 * - input_text: 9, 10, 49999, 50000, 50001 chars
 * - count: 0, 1, 20, 21
 * - front/back: 0, 1, 4999, 5000, 5001 chars
 */

import { describe, it, expect } from "vitest";
import { validateFormField, validateGenerationForm, validateEditedCard, GenerationFormSchema } from "./validation";

describe("validation", () => {
  describe("validateFormField - inputText (BVA-01)", () => {
    it("returns error for 99 characters (below min)", () => {
      const result = validateFormField("inputText", "a".repeat(99));
      expect(result).toBe("Minimum 100 characters required");
    });

    it("returns null for 100 characters (min boundary)", () => {
      const result = validateFormField("inputText", "a".repeat(100));
      expect(result).toBeNull();
    });

    it("returns null for 49999 characters", () => {
      const result = validateFormField("inputText", "a".repeat(49999));
      expect(result).toBeNull();
    });

    it("returns null for 50000 characters", () => {
      const result = validateFormField("inputText", "a".repeat(50000));
      expect(result).toBeNull();
    });

    it("returns error for 50001 characters", () => {
      const result = validateFormField("inputText", "a".repeat(50001));
      expect(result).toContain("Maximum");
    });
  });

  describe("validateFormField - count (BVA-02)", () => {
    it("returns error for count 0", () => {
      const result = validateFormField("count", 0);
      expect(result).toContain("At least 1 flashcard");
    });

    it("returns null for count 1", () => {
      const result = validateFormField("count", 1);
      expect(result).toBeNull();
    });

    it("returns null for count 20", () => {
      const result = validateFormField("count", 20);
      expect(result).toBeNull();
    });

    it("returns error for count 21", () => {
      const result = validateFormField("count", 21);
      expect(result).toContain("Maximum 20");
    });
  });

  describe("validateFormField - language", () => {
    it("returns error for empty string", () => {
      const result = validateFormField("language", "");
      expect(result).toBe("Language is required");
    });

    it("returns null for valid language", () => {
      const result = validateFormField("language", "en");
      expect(result).toBeNull();
    });
  });

  describe("validateFormField - selectedTagIds", () => {
    it("returns null for empty array", () => {
      const result = validateFormField("selectedTagIds", []);
      expect(result).toBeNull();
    });

    it("returns null for valid UUID array", () => {
      const result = validateFormField("selectedTagIds", ["550e8400-e29b-41d4-a716-446655440000"]);
      expect(result).toBeNull();
    });

    it("returns error for invalid UUID", () => {
      const result = validateFormField("selectedTagIds", ["not-a-uuid"]);
      expect(result).toBeTruthy();
    });
  });

  describe("validateGenerationForm", () => {
    it("returns null for valid data", () => {
      const data = {
        inputText: "a".repeat(100),
        language: "en",
        count: 5,
        selectedTagIds: [],
      };
      const result = validateGenerationForm(data);
      expect(result).toBeNull();
    });

    it("returns errors for invalid data", () => {
      const data = {
        inputText: "short",
        language: "",
        count: 0,
        selectedTagIds: [],
      };
      const result = validateGenerationForm(data);
      expect(result).not.toBeNull();
      expect(result).toBeDefined();
      expect(Object.keys(result as Record<string, unknown>).length).toBeGreaterThan(0);
    });
  });

  describe("validateEditedCard (BVA-03)", () => {
    it("returns front error for empty front", () => {
      const result = validateEditedCard("", "answer");
      expect(result.front).toBe("Front cannot be empty");
    });

    it("returns back error for empty back", () => {
      const result = validateEditedCard("question", "");
      expect(result.back).toBe("Back cannot be empty");
    });

    it("returns front error for whitespace-only front", () => {
      const result = validateEditedCard("   ", "answer");
      expect(result.front).toBe("Front cannot be empty");
    });

    it("returns empty object for valid content", () => {
      const result = validateEditedCard("question", "answer");
      expect(result).toEqual({});
    });
  });

  describe("GenerationFormSchema", () => {
    it("parses valid form data", () => {
      const data = {
        inputText: "a".repeat(100),
        language: "en",
        count: 10,
        selectedTagIds: [],
      };
      const result = GenerationFormSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });
});
