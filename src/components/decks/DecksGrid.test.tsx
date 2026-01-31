import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DecksGrid } from "./DecksGrid";
import type { DeckListItemDTO } from "./types";

const createDeck = (id: string, name: string): DeckListItemDTO => ({
  id,
  name,
  description: null,
  type: "manual",
  card_count: 0,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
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
});
