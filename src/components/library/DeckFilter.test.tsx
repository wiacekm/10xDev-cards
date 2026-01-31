/**
 * DeckFilter – Unit tests
 *
 * Tests select rendering, "all" vs deck selection, and onChange (null for all).
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeckFilter } from "./DeckFilter";

const mockDecks = [
  {
    id: "deck-1",
    name: "Deck A",
    description: null,
    type: "manual" as const,
    card_count: 5,
    is_archived: false,
    created_at: "2025-01-01",
    updated_at: "2025-01-01",
  },
  {
    id: "deck-2",
    name: "Deck B",
    description: null,
    type: "manual" as const,
    card_count: 10,
    is_archived: false,
    created_at: "2025-01-01",
    updated_at: "2025-01-01",
  },
];

describe("DeckFilter", () => {
  describe("Rendering", () => {
    it("should render trigger with aria-label", () => {
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId={null} onChange={vi.fn()} />
      );
      expect(screen.getByRole("combobox", { name: "Filtruj po talii" })).toBeInTheDocument();
    });

    it("should display Wszystkie talie when selectedDeckId is null", () => {
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId={null} onChange={vi.fn()} />
      );
      expect(screen.getByText("Wszystkie talie")).toBeInTheDocument();
    });

    it("should display deck name when a deck is selected", () => {
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId="deck-1" onChange={vi.fn()} />
      );
      expect(screen.getByText("Deck A")).toBeInTheDocument();
    });

    it("should render all decks as options when opened", async () => {
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId={null} onChange={vi.fn()} />
      );
      await userEvent.click(screen.getByRole("combobox"));
      expect(screen.getByRole("option", { name: "Wszystkie talie" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Deck A" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Deck B" })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange with null when Wszystkie talie is selected", async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId="deck-1" onChange={onChange} />
      );
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: "Wszystkie talie" }));
      expect(onChange).toHaveBeenCalledWith(null);
    });

    it("should call onChange with deck id when a deck is selected", async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DeckFilter availableDecks={mockDecks} selectedDeckId={null} onChange={onChange} />
      );
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: "Deck B" }));
      expect(onChange).toHaveBeenCalledWith("deck-2");
    });
  });
});
