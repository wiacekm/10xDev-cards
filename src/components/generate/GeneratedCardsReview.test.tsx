/**
 * GeneratedCardsReview – Unit tests
 *
 * Tests empty state, BatchActionBar, card list, select all, save/cancel callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { GeneratedCardsReview } from "./GeneratedCardsReview";
import type { EditableGeneratedCard } from "./types";

const createMockCard = (overrides: Partial<EditableGeneratedCard> = {}): EditableGeneratedCard =>
  ({
    front: "Q1",
    back: "A1",
    suggested_tags: [],
    source: { excerpt: "excerpt", start_offset: 0, end_offset: 5 },
    estimated_difficulty: 0.5,
    index: 0,
    isSelected: false,
    editedFront: "Q1",
    editedBack: "A1",
    editedTags: [],
    isDirty: false,
    validationErrors: {},
    ...overrides,
  }) as EditableGeneratedCard;

const defaultProps = {
  batchId: "batch-1",
  cards: [createMockCard(), createMockCard({ index: 1, front: "Q2", back: "A2", editedFront: "Q2", editedBack: "A2" })],
  onCardsChange: vi.fn(),
  onSave: vi.fn(),
  onCancel: vi.fn(),
  isSaving: false,
  availableTags: [],
};

describe("GeneratedCardsReview", () => {
  describe("Rendering", () => {
    it("should render header and description", () => {
      renderWithProviders(<GeneratedCardsReview {...defaultProps} />);
      expect(screen.getByRole("heading", { name: /Review Generated Cards/i })).toBeInTheDocument();
      expect(screen.getByText(/Review, edit, and select/i)).toBeInTheDocument();
    });

    it("should render region with aria-label", () => {
      renderWithProviders(<GeneratedCardsReview {...defaultProps} />);
      expect(screen.getByRole("region", { name: /Review generated flashcards/i })).toBeInTheDocument();
    });

    it("should render empty state when no cards", () => {
      renderWithProviders(<GeneratedCardsReview {...defaultProps} cards={[]} />);
      expect(screen.getByText(/No cards to review/i)).toBeInTheDocument();
    });

    it("should render BatchActionBar with correct counts", () => {
      renderWithProviders(<GeneratedCardsReview {...defaultProps} />);
      expect(screen.getByText("0 of 2 selected")).toBeInTheDocument();
    });

    it("should render FlashcardPreviewItem for each card", () => {
      renderWithProviders(<GeneratedCardsReview {...defaultProps} />);
      expect(screen.getByText("Card 1")).toBeInTheDocument();
      expect(screen.getByText("Card 2")).toBeInTheDocument();
    });
  });

  describe("Selection", () => {
    it("should call onCardsChange when select all is checked", async () => {
      const onCardsChange = vi.fn();
      renderWithProviders(<GeneratedCardsReview {...defaultProps} onCardsChange={onCardsChange} />);

      await userEvent.click(screen.getByRole("checkbox", { name: /Select all cards/i }));

      expect(onCardsChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ isSelected: true }),
          expect.objectContaining({ isSelected: true }),
        ])
      );
    });

    it("should call onCardsChange when select all is unchecked", async () => {
      const cards = [
        createMockCard({ isSelected: true }),
        createMockCard({ index: 1, front: "Q2", back: "A2", editedFront: "Q2", editedBack: "A2", isSelected: true }),
      ];
      const onCardsChange = vi.fn();
      renderWithProviders(
        <GeneratedCardsReview {...defaultProps} cards={cards} onCardsChange={onCardsChange} />
      );

      await userEvent.click(screen.getByRole("checkbox", { name: /Select all cards/i }));

      expect(onCardsChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ isSelected: false }),
          expect.objectContaining({ isSelected: false }),
        ])
      );
    });
  });

  describe("Actions", () => {
    it("should call onCancel when Cancel button is clicked", async () => {
      const onCancel = vi.fn();
      renderWithProviders(<GeneratedCardsReview {...defaultProps} onCancel={onCancel} />);
      await userEvent.click(screen.getByRole("button", { name: /Cancel/i }));
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("should call onSave when Save Selected is clicked with selected cards", async () => {
      const cards = [
        createMockCard({ isSelected: true }),
        createMockCard({ index: 1, front: "Q2", back: "A2", editedFront: "Q2", editedBack: "A2", isSelected: false }),
      ];
      const onSave = vi.fn();
      renderWithProviders(<GeneratedCardsReview {...defaultProps} cards={cards} onSave={onSave} />);

      await userEvent.click(screen.getByRole("button", { name: /Save Selected \(1\)/i }));

      expect(onSave).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ isSelected: true })])
      );
      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  describe("Validation errors display", () => {
    it("should show cards with errors count when selected cards have validation errors", () => {
      const cards = [
        createMockCard({
          isSelected: true,
          validationErrors: { front: "Front cannot be empty" },
        }),
      ];
      renderWithProviders(<GeneratedCardsReview {...defaultProps} cards={cards} />);
      expect(screen.getByText(/1 card with errors/i)).toBeInTheDocument();
    });
  });
});
