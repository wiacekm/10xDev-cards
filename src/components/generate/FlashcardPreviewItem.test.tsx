/**
 * FlashcardPreviewItem – Unit tests
 *
 * Tests rendering, difficulty badge, checkbox selection, accordion,
 * validation errors, and onCardChange callbacks.
 */

import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { fireEvent } from "@testing-library/react";
import { Accordion } from "@/components/ui/accordion";
import { FlashcardPreviewItem } from "./FlashcardPreviewItem";
import type { EditableGeneratedCard } from "./types";

function wrapInAccordion(ui: React.ReactElement): React.ReactElement {
  return <Accordion type="multiple">{ui}</Accordion>;
}

const createMockCard = (overrides: Partial<EditableGeneratedCard> = {}): EditableGeneratedCard =>
  ({
    front: "What is React?",
    back: "A JavaScript library for building user interfaces.",
    suggested_tags: [{ id: "t1", name: "React" }],
    source: { excerpt: "React is a library...", start_offset: 0, end_offset: 20 },
    estimated_difficulty: 0.5,
    index: 0,
    isSelected: false,
    editedFront: "What is React?",
    editedBack: "A JavaScript library for building user interfaces.",
    editedTags: [{ id: "t1", name: "React" }],
    isDirty: false,
    validationErrors: {},
    ...overrides,
  }) as EditableGeneratedCard;

const availableTags = [
  { id: "t1", name: "React" },
  { id: "t2", name: "JavaScript" },
];

describe("FlashcardPreviewItem", () => {
  const defaultProps = {
    card: createMockCard(),
    index: 0,
    isSelected: false,
    onSelectionChange: vi.fn(),
    onCardChange: vi.fn(),
    availableTags,
  };

  describe("Rendering", () => {
    it("should render card preview with front and back truncated", () => {
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} />));
      expect(screen.getByText(/Q:/)).toBeInTheDocument();
      expect(screen.getByText(/What is React\?/)).toBeInTheDocument();
      expect(screen.getByText(/A:/)).toBeInTheDocument();
    });

    it("should render Card N label", () => {
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} index={2} />));
      expect(screen.getByText("Card 3")).toBeInTheDocument();
    });

    it("should show Easy badge for difficulty <= 0.3", () => {
      renderWithProviders(
        wrapInAccordion(<FlashcardPreviewItem {...defaultProps} card={createMockCard({ estimated_difficulty: 0.2 })} />)
      );
      expect(screen.getByText("Easy")).toBeInTheDocument();
    });

    it("should show Medium badge for difficulty 0.3-0.6", () => {
      renderWithProviders(
        wrapInAccordion(<FlashcardPreviewItem {...defaultProps} card={createMockCard({ estimated_difficulty: 0.5 })} />)
      );
      expect(screen.getByText("Medium")).toBeInTheDocument();
    });

    it("should show Hard badge for difficulty > 0.6", () => {
      renderWithProviders(
        wrapInAccordion(<FlashcardPreviewItem {...defaultProps} card={createMockCard({ estimated_difficulty: 0.8 })} />)
      );
      expect(screen.getByText("Hard")).toBeInTheDocument();
    });

    it("should show Edited badge when isDirty", () => {
      renderWithProviders(
        wrapInAccordion(<FlashcardPreviewItem {...defaultProps} card={createMockCard({ isDirty: true })} />)
      );
      expect(screen.getByText("Edited")).toBeInTheDocument();
    });

    it("should display source excerpt when accordion expanded", async () => {
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} />));
      await userEvent.click(screen.getByRole("button", { name: /What is React\?/i }));
      expect(screen.getByText(/Source Excerpt/i)).toBeInTheDocument();
    });
  });

  describe("Selection", () => {
    it("should render checkbox with correct label", () => {
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} />));
      expect(screen.getByRole("checkbox", { name: /Select card 1/i })).toBeInTheDocument();
    });

    it("should call onSelectionChange when checkbox is clicked", async () => {
      const onSelectionChange = vi.fn();
      renderWithProviders(
        wrapInAccordion(<FlashcardPreviewItem {...defaultProps} onSelectionChange={onSelectionChange} />)
      );
      await userEvent.click(screen.getByRole("checkbox"));
      expect(onSelectionChange).toHaveBeenCalledWith(0, true);
    });
  });

  describe("Accordion expansion", () => {
    it("should expand to show Front and Back textareas when accordion is opened", async () => {
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} />));
      await userEvent.click(screen.getByRole("button", { name: /What is React\?/i }));
      expect(screen.getByLabelText(/Front \(Question\)/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Back \(Answer\)/i)).toBeInTheDocument();
    });
  });

  describe("Card editing", () => {
    it("should call onCardChange when front textarea changes", async () => {
      const onCardChange = vi.fn();
      renderWithProviders(wrapInAccordion(<FlashcardPreviewItem {...defaultProps} onCardChange={onCardChange} />));
      await userEvent.click(screen.getByRole("button", { name: /What is React\?/i }));
      const frontTextarea = screen.getByLabelText(/Front \(Question\)/i);
      fireEvent.change(frontTextarea, { target: { value: "New question" } });
      expect(onCardChange).toHaveBeenCalledWith(0, expect.objectContaining({ editedFront: "New question" }));
    });
  });

  describe("Validation errors", () => {
    it("should display front validation error when present", async () => {
      renderWithProviders(
        wrapInAccordion(
          <FlashcardPreviewItem
            {...defaultProps}
            card={createMockCard({ validationErrors: { front: "Front cannot be empty" } })}
          />
        )
      );
      await userEvent.click(screen.getByRole("button", { name: /What is React\?/i }));
      expect(screen.getByText("Front cannot be empty")).toBeInTheDocument();
    });
  });
});
