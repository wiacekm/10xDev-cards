/**
 * AddCardsSection – Unit tests
 *
 * Tests rendering states, user interactions, and callback behavior.
 * useAddCards is mocked to isolate component logic.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { AddCardsSection } from "./AddCardsSection";
import type { UseAddCardsReturn } from "./types";
import type { FlashcardListItemDTO } from "../../types";

// ============================================================================
// MOCKS
// ============================================================================

const defaultMockReturn: UseAddCardsReturn = {
  searchQuery: "",
  setSearchQuery: vi.fn(),
  searchResults: [],
  isSearching: false,
  selectedIds: new Set<string>(),
  toggleSelection: vi.fn(),
  clearSelection: vi.fn(),
  addSelectedCards: vi.fn().mockResolvedValue(undefined),
  isAdding: false,
};

vi.mock("./hooks/useAddCards", () => ({
  useAddCards: vi.fn(),
}));

import { useAddCards } from "./hooks/useAddCards";

// ============================================================================
// TEST DATA
// ============================================================================

const createFlashcard = (id: string, front: string): FlashcardListItemDTO => ({
  id,
  front,
  back: `back-${id}`,
  tags: [],
  state: "new",
  due: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
});

// ============================================================================
// TESTS
// ============================================================================

describe("AddCardsSection", () => {
  const defaultProps = {
    deckId: "deck-1",
    currentCardIds: [] as string[],
    onCardsAdded: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAddCards).mockReturnValue({
      ...defaultMockReturn,
      setSearchQuery: vi.fn(),
      toggleSelection: vi.fn(),
      clearSelection: vi.fn(),
      addSelectedCards: vi.fn().mockResolvedValue(undefined),
    });
  });

  describe("Rendering – structure", () => {
    it("should render card title and description", () => {
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText("Dodaj fiszki")).toBeInTheDocument();
      expect(
        screen.getByText(/wyszukaj fiszki w bibliotece i dodaj je do tej talii/i)
      ).toBeInTheDocument();
    });

    it("should render search input with placeholder and aria-label", () => {
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const input = screen.getByRole("searchbox", { name: /szukaj fiszek/i });
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute("placeholder", "Szukaj fiszek do dodania...");
    });

    it("should call useAddCards with deckId and currentCardIds", () => {
      renderWithProviders(
        <AddCardsSection deckId="my-deck" currentCardIds={["id-a", "id-b"]} onCardsAdded={vi.fn()} />
      );

      expect(useAddCards).toHaveBeenCalledTimes(1);
      expect(useAddCards).toHaveBeenCalledWith("my-deck", ["id-a", "id-b"]);
    });
  });

  describe("Rendering – hint when no query", () => {
    it("should show hint to type at least 2 characters when query is empty", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "",
        searchResults: [],
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(
        screen.getByText(/wpisz co najmniej 2 znaki, aby wyszukać fiszki/i)
      ).toBeInTheDocument();
    });

    it("should show hint when query has 1 character (hasQuery false)", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "a",
        searchResults: [],
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(
        screen.getByText(/wpisz co najmniej 2 znaki, aby wyszukać fiszki/i)
      ).toBeInTheDocument();
    });
  });

  describe("Rendering – loading state", () => {
    it("should show loading indicator when isSearching is true", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        isSearching: true,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText(/wyszukiwanie/i)).toBeInTheDocument();
    });
  });

  describe("Rendering – search results", () => {
    const mockResults = [
      createFlashcard("id-1", "First flashcard"),
      createFlashcard("id-2", "Second flashcard"),
    ];

    it("should display search results count when results exist", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: mockResults,
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText(/znaleziono 2 fiszki/i)).toBeInTheDocument();
    });

    it("should display singular form for 1 result", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: [mockResults[0]],
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText(/znaleziono 1 fiszkę/i)).toBeInTheDocument();
    });

    it("should display plural form for 5+ results", () => {
      const fiveResults = Array.from({ length: 5 }, (_, i) =>
        createFlashcard(`id-${i}`, `Card ${i}`)
      );
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: fiveResults,
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText(/znaleziono 5 fiszek/i)).toBeInTheDocument();
    });

    it("should render SearchResultItem for each result", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: mockResults,
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.getByText("First flashcard")).toBeInTheDocument();
      expect(screen.getByText("Second flashcard")).toBeInTheDocument();
    });
  });

  describe("Rendering – no results state", () => {
    it("should show no results message when query has results but none match", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "xyz",
        searchResults: [],
        isSearching: false,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(
        screen.getByText(/nie znaleziono fiszek pasujących do zapytania/i)
      ).toBeInTheDocument();
    });
  });

  describe("Rendering – all cards already in deck", () => {
    it("should show message when all matching cards are already in deck", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: [],
        isSearching: false,
      });

      renderWithProviders(
        <AddCardsSection {...defaultProps} currentCardIds={["some-id"]} />
      );

      expect(
        screen.getByText(/wszystkie pasujące fiszki są już w tej talii/i)
      ).toBeInTheDocument();
    });
  });

  describe("Rendering – clear search button", () => {
    it("should show clear button when search query is not empty", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "abc",
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const clearButton = screen.getByRole("button", { name: /wyczyść wyszukiwanie/i });
      expect(clearButton).toBeInTheDocument();
    });

    it("should not show clear button when search query is empty", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "",
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.queryByRole("button", { name: /wyczyść wyszukiwanie/i })).not.toBeInTheDocument();
    });
  });

  describe("Rendering – add button and selected count", () => {
    it("should not show add button when no cards selected", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(),
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.queryByRole("button", { name: /dodaj \d+ fisz/i })).not.toBeInTheDocument();
    });

    it("should show add button with singular form for 1 selected card", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchResults: [createFlashcard("id-1", "Card")],
        selectedIds: new Set(["id-1"]),
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const addButton = screen.getByRole("button", { name: /dodaj 1 fiszkę/i });
      expect(addButton).toBeInTheDocument();
    });

    it("should show add button with form 'fiszki' for 2-4 selected cards", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(["id-1", "id-2", "id-3"]),
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const addButton = screen.getByRole("button", { name: /dodaj 3 fiszki/i });
      expect(addButton).toBeInTheDocument();
    });

    it("should show add button with form 'fiszek' for 5+ selected cards", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(["a", "b", "c", "d", "e"]),
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const addButton = screen.getByRole("button", { name: /dodaj 5 fiszek/i });
      expect(addButton).toBeInTheDocument();
    });

    it("should show loading state on add button when isAdding is true", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(["id-1"]),
        isAdding: true,
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const addButton = screen.getByRole("button", { name: /dodawanie/i });
      expect(addButton).toBeInTheDocument();
      expect(addButton).toBeDisabled();
    });
  });

  describe("User interactions – search input", () => {
    it("should call setSearchQuery when user types in search input", async () => {
      const setSearchQuery = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        setSearchQuery,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const input = screen.getByRole("searchbox", { name: /szukaj fiszek/i });
      await user.type(input, "react");

      expect(setSearchQuery).toHaveBeenCalled();
    });
  });

  describe("User interactions – clear search", () => {
    it("should call setSearchQuery and clearSelection when clear button is clicked", async () => {
      const setSearchQuery = vi.fn();
      const clearSelection = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        setSearchQuery,
        clearSelection,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const clearButton = screen.getByRole("button", { name: /wyczyść wyszukiwanie/i });
      await user.click(clearButton);

      expect(setSearchQuery).toHaveBeenCalledWith("");
      expect(clearSelection).toHaveBeenCalledTimes(1);
    });
  });

  describe("User interactions – add button", () => {
    it("should call addSelectedCards and onCardsAdded when add button is clicked", async () => {
      const addSelectedCards = vi.fn().mockResolvedValue(undefined);
      const onCardsAdded = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(["id-1", "id-2"]),
        addSelectedCards,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} onCardsAdded={onCardsAdded} />);

      const addButton = screen.getByRole("button", { name: /dodaj 2 fiszki/i });
      await user.click(addButton);

      expect(addSelectedCards).toHaveBeenCalledTimes(1);
      expect(onCardsAdded).toHaveBeenCalledWith(2);
    });

    it("should call onCardsAdded with correct count after add completes", async () => {
      const addSelectedCards = vi.fn().mockResolvedValue(undefined);
      const onCardsAdded = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(["a", "b", "c"]),
        addSelectedCards,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} onCardsAdded={onCardsAdded} />);

      await user.click(screen.getByRole("button", { name: /dodaj 3 fiszki/i }));

      expect(onCardsAdded).toHaveBeenCalledWith(3);
    });
  });

  describe("User interactions – Enter key", () => {
    it("should trigger add when Enter is pressed with selection and not adding", async () => {
      const addSelectedCards = vi.fn().mockResolvedValue(undefined);
      const onCardsAdded = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        selectedIds: new Set(["id-1"]),
        addSelectedCards,
        isAdding: false,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} onCardsAdded={onCardsAdded} />);

      const input = screen.getByRole("searchbox", { name: /szukaj fiszek/i });
      await user.click(input);
      await user.keyboard("{Enter}");

      expect(addSelectedCards).toHaveBeenCalledTimes(1);
      expect(onCardsAdded).toHaveBeenCalledWith(1);
    });

    it("should not trigger add when Enter is pressed with no selection", async () => {
      const addSelectedCards = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        selectedIds: new Set(),
        addSelectedCards,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const input = screen.getByRole("searchbox", { name: /szukaj fiszek/i });
      await user.click(input);
      await user.keyboard("{Enter}");

      expect(addSelectedCards).not.toHaveBeenCalled();
    });
  });

  describe("User interactions – Odznacz wszystkie", () => {
    it("should call clearSelection when Odznacz wszystkie is clicked", async () => {
      const clearSelection = vi.fn();
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: [createFlashcard("id-1", "Card")],
        selectedIds: new Set(["id-1"]),
        clearSelection,
      });

      const user = userEvent.setup();
      renderWithProviders(<AddCardsSection {...defaultProps} />);

      const deselectButton = screen.getByRole("button", { name: /odznacz wszystkie/i });
      await user.click(deselectButton);

      expect(clearSelection).toHaveBeenCalledTimes(1);
    });

    it("should not show Odznacz wszystkie when no cards selected", () => {
      vi.mocked(useAddCards).mockReturnValue({
        ...defaultMockReturn,
        searchQuery: "test",
        searchResults: [createFlashcard("id-1", "Card")],
        selectedIds: new Set(),
      });

      renderWithProviders(<AddCardsSection {...defaultProps} />);

      expect(screen.queryByRole("button", { name: /odznacz wszystkie/i })).not.toBeInTheDocument();
    });
  });
});
