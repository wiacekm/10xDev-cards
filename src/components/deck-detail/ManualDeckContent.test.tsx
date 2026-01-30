/**
 * ManualDeckContent – Unit tests
 * useDeckDetail is mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { ManualDeckContent } from "./ManualDeckContent";
import type { UseDeckDetailReturn } from "./types";
import type { FlashcardListItemDTO } from "../../types";

const createCard = (id: string, front: string): FlashcardListItemDTO => ({
  id,
  front,
  back: `back-${id}`,
  tags: [],
  state: "new",
  due: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
});

vi.mock("./hooks/useDeckDetail", () => ({ useDeckDetail: vi.fn() }));

import { useDeckDetail } from "./hooks/useDeckDetail";

describe("ManualDeckContent", () => {
  beforeEach(() => {
    vi.mocked(useDeckDetail).mockReturnValue({
      deck: undefined,
      cards: [createCard("id-1", "Card one")],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as UseDeckDetailReturn);
  });

  it("should render AddCardsSection title", () => {
    renderWithProviders(<ManualDeckContent deckId="deck-1" onCardsUpdated={vi.fn()} />);
    expect(screen.getByText("Dodaj fiszki")).toBeInTheDocument();
  });

  it("should render CurrentCardsSection title", () => {
    renderWithProviders(<ManualDeckContent deckId="deck-1" onCardsUpdated={vi.fn()} />);
    expect(screen.getByText(/fiszki w talii/i)).toBeInTheDocument();
  });

  it("should call useDeckDetail with deckId", () => {
    renderWithProviders(<ManualDeckContent deckId="my-deck" onCardsUpdated={vi.fn()} />);
    expect(useDeckDetail).toHaveBeenCalledWith("my-deck");
  });
});
