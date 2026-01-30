/**
 * DeckDetailContent – Unit tests
 *
 * Tests loading, error, not found, and success states; manual vs dynamic content.
 * useDeckDetail and useAvailableTagsQuery are mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DeckDetailContent } from "./DeckDetailContent";
import type { UseDeckDetailReturn } from "./types";
import type { DeckDetailDTO } from "./types";
import type { TagDTO } from "./types";

vi.mock("./hooks/useDeckDetail", () => ({
  useDeckDetail: vi.fn(),
}));

vi.mock("@/components/decks/hooks/useDecksQuery", () => ({
  useAvailableTagsQuery: vi.fn(() => ({ data: [] })),
  useDynamicDeckCount: vi.fn(() => ({ count: 0, isLoading: false, error: null })),
}));

import { useDeckDetail } from "./hooks/useDeckDetail";

const createDeck = (overrides: Partial<DeckDetailDTO> = {}): DeckDetailDTO => ({
  id: "deck-1",
  name: "My Deck",
  description: "Desc",
  type: "manual",
  card_count: 5,
  due_count: 2,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

describe("DeckDetailContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDeckDetail).mockReturnValue({
      deck: createDeck(),
      cards: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as UseDeckDetailReturn);
  });

  describe("Rendering – loading state", () => {
    it("should show loading when isLoading is true", () => {
      vi.mocked(useDeckDetail).mockReturnValue({
        deck: undefined,
        cards: [],
        isLoading: true,
        error: null,
        refetch: vi.fn(),
      } as unknown as UseDeckDetailReturn);

      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByText(/ładowanie talii/i)).toBeInTheDocument();
    });
  });

  describe("Rendering – error state", () => {
    it("should show error alert when error is set", () => {
      vi.mocked(useDeckDetail).mockReturnValue({
        deck: undefined,
        cards: [],
        isLoading: false,
        error: new Error("Network error"),
        refetch: vi.fn(),
      } as unknown as UseDeckDetailReturn);

      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/błąd/i)).toBeInTheDocument();
      expect(screen.getByText(/spróbuj ponownie/i)).toBeInTheDocument();
    });
  });

  describe("Rendering – not found state", () => {
    it("should show not found when deck is undefined and no error", () => {
      vi.mocked(useDeckDetail).mockReturnValue({
        deck: undefined,
        cards: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as UseDeckDetailReturn);

      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByText(/nie znaleziono/i)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /wróć do listy talii/i })).toHaveAttribute("href", "/app/decks");
    });
  });

  describe("Rendering – success state", () => {
    it("should render header and stats when deck is loaded", () => {
      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByRole("heading", { name: "My Deck" })).toBeInTheDocument();
      expect(screen.getByText("Wszystkich kart")).toBeInTheDocument();
      expect(screen.getByText("Do nauki")).toBeInTheDocument();
    });

    it("should render ManualDeckContent when deck type is manual", () => {
      vi.mocked(useDeckDetail).mockReturnValue({
        deck: createDeck({ type: "manual" }),
        cards: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as UseDeckDetailReturn);

      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByText("Dodaj fiszki")).toBeInTheDocument();
    });

    it("should render DynamicDeckContent when deck type is dynamic", () => {
      vi.mocked(useDeckDetail).mockReturnValue({
        deck: createDeck({ type: "dynamic" }),
        cards: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as UseDeckDetailReturn);

      renderWithProviders(<DeckDetailContent deckId="deck-1" />);

      expect(screen.getByText("Filtry talii")).toBeInTheDocument();
    });
  });
});
