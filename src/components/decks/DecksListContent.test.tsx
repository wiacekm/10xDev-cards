/**
 * DecksListContent – Unit tests
 *
 * Tests loading state (skeleton), error state, empty state, and success state (grid).
 * Hooks are mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DecksListContent } from "./DecksListContent";
import type { DeckListItemDTO } from "./types";

vi.mock("./hooks", () => ({
  useDecksFilters: vi.fn(),
  useDecksQuery: vi.fn(),
  useAvailableTagsQuery: vi.fn(),
  useDeckMutations: vi.fn(),
}));

import { useDecksFilters, useDecksQuery, useAvailableTagsQuery, useDeckMutations } from "./hooks";
import { DEFAULT_DECKS_FILTERS } from "./types";

describe("DecksListContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDecksFilters).mockReturnValue({
      filters: DEFAULT_DECKS_FILTERS,
      updateFilters: vi.fn(),
      resetFilters: vi.fn(),
      hasActiveFilters: false,
    });
    vi.mocked(useAvailableTagsQuery).mockReturnValue({ data: [] });
    vi.mocked(useDeckMutations).mockReturnValue({
      createDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      updateDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      deleteDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
    });
  });

  it("should show skeleton when loading", () => {
    vi.mocked(useDecksQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isFetching: true,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<DecksListContent />);
    expect(screen.getByRole("status", { name: /Ładowanie talii/i })).toBeInTheDocument();
  });

  it("should show error message and retry button when error", () => {
    vi.mocked(useDecksQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      error: new Error("Failed to load"),
      refetch: vi.fn(),
    });
    renderWithProviders(<DecksListContent />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Wystąpił błąd podczas ładowania talii/i);
    expect(screen.getByRole("button", { name: /Spróbuj ponownie/i })).toBeInTheDocument();
  });

  it("should show empty state (no-decks) when no decks and no active filters", () => {
    vi.mocked(useDecksQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<DecksListContent />);
    expect(screen.getByRole("status", { name: "Brak talii" })).toBeInTheDocument();
  });

  it("should show empty state (no-results) when no decks and has active filters", () => {
    vi.mocked(useDecksFilters).mockReturnValue({
      filters: { ...DEFAULT_DECKS_FILTERS, type: "manual" },
      updateFilters: vi.fn(),
      resetFilters: vi.fn(),
      hasActiveFilters: true,
    });
    vi.mocked(useDecksQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<DecksListContent />);
    expect(screen.getByRole("status", { name: "Nie znaleziono talii" })).toBeInTheDocument();
  });

  it("should show DecksGrid when decks are loaded", () => {
    const decks: DeckListItemDTO[] = [
      {
        id: "d1",
        name: "Deck One",
        description: null,
        type: "manual",
        card_count: 0,
        is_archived: false,
        created_at: "2025-01-01T00:00:00Z",
        updated_at: "2025-01-01T00:00:00Z",
      },
    ];
    vi.mocked(useDecksQuery).mockReturnValue({
      data: decks,
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<DecksListContent />);
    expect(screen.getByRole("list", { name: /Lista talii/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Zobacz szczegóły talii Deck One/i })).toBeInTheDocument();
  });
});
