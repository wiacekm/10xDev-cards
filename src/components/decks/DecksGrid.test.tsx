import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DecksGrid } from "./DecksGrid";
import type { DeckListItemDTO } from "./types";

const createDeck = (id: string, name: string, overrides: Partial<DeckListItemDTO> = {}): DeckListItemDTO => ({
  id,
  name,
  description: null,
  type: "manual",
  card_count: 0,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

const callbacks = {
  onStartLearning: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onViewDetails: vi.fn(),
};

describe("DecksGrid", () => {
  it("renders list with aria-label", () => {
    renderWithProviders(<DecksGrid decks={[]} {...callbacks} />);
    expect(screen.getByRole("list", { name: /Lista talii/i })).toBeInTheDocument();
  });

  it("renders empty list when decks is empty", () => {
    renderWithProviders(<DecksGrid decks={[]} {...callbacks} />);
    expect(screen.getByRole("list").children.length).toBe(0);
  });

  it("renders DeckCards for each deck", () => {
    const decks = [createDeck("1", "Deck One"), createDeck("2", "Deck Two")];
    renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
    expect(screen.getByRole("button", { name: /Zobacz szczegóły talii Deck One/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Zobacz szczegóły talii Deck Two/i })).toBeInTheDocument();
  });

  it("renders listitems for each deck", () => {
    const decks = [createDeck("1", "A"), createDeck("2", "B")];
    renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  describe("callbacks", () => {
    it("calls onViewDetails with deck id when view details is clicked", async () => {
      const decks = [createDeck("deck-1", "Deck One")];
      renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
      await userEvent.click(screen.getByRole("button", { name: /Zobacz szczegóły talii Deck One/i }));
      expect(callbacks.onViewDetails).toHaveBeenCalledWith("deck-1");
    });

    it("calls onStartLearning with deck id when start learning is clicked", async () => {
      const decks = [createDeck("deck-1", "Deck One", { card_count: 2 })];
      renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
      await userEvent.click(screen.getByRole("button", { name: /Rozpocznij naukę talii Deck One/i }));
      expect(callbacks.onStartLearning).toHaveBeenCalledWith("deck-1");
    });

    it("calls onEdit with deck when edit is chosen from menu", async () => {
      const decks = [createDeck("deck-1", "Deck One")];
      renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
      await userEvent.click(screen.getByRole("button", { name: /Opcje dla talii Deck One/i }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Edytuj/i }));
      expect(callbacks.onEdit).toHaveBeenCalledWith(decks[0]);
    });

    it("calls onDelete with deck id and name when delete is chosen from menu", async () => {
      const decks = [createDeck("deck-1", "Deck One")];
      renderWithProviders(<DecksGrid decks={decks} {...callbacks} />);
      await userEvent.click(screen.getByRole("button", { name: /Opcje dla talii Deck One/i }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Usuń/i }));
      expect(callbacks.onDelete).toHaveBeenCalledWith("deck-1", "Deck One");
    });
  });
});
