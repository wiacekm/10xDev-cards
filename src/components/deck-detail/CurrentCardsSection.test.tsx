/**
 * CurrentCardsSection – Unit tests
 *
 * Tests rendering states (loading, empty, table), remove flow (open dialog, confirm), and callbacks.
 * useRemoveCard is mocked to isolate component logic.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { CurrentCardsSection } from "./CurrentCardsSection";
import type { UseRemoveCardReturn } from "./types";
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

vi.mock("./hooks/useRemoveCard", () => ({
  useRemoveCard: vi.fn(),
}));

import { useRemoveCard } from "./hooks/useRemoveCard";

describe("CurrentCardsSection", () => {
  const defaultProps = {
    deckId: "deck-1",
    cards: [createCard("id-1", "Card one"), createCard("id-2", "Card two")],
    isLoading: false,
    onCardRemoved: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRemoveCard).mockReturnValue({
      removeCard: vi.fn().mockResolvedValue(undefined),
      isRemoving: false,
      removingCardId: null,
    } as unknown as UseRemoveCardReturn);
    Object.defineProperty(window, "location", {
      value: { href: "" },
      writable: true,
    });
  });

  describe("Rendering – structure", () => {
    it("should render section title with card count when not loading", () => {
      renderWithProviders(<CurrentCardsSection {...defaultProps} />);

      expect(screen.getByText(/fiszki w talii \(2\)/i)).toBeInTheDocument();
    });

    it("should render section title without count when loading", () => {
      renderWithProviders(<CurrentCardsSection {...defaultProps} isLoading={true} />);

      expect(screen.getByText(/fiszki w talii/i)).toBeInTheDocument();
      expect(screen.queryByText(/fiszki w talii \(2\)/i)).not.toBeInTheDocument();
    });

    it("should render description about clicking row", () => {
      renderWithProviders(<CurrentCardsSection {...defaultProps} />);

      expect(
        screen.getByText(/kliknij wiersz, aby przejść do szczegółów fiszki/i)
      ).toBeInTheDocument();
    });
  });

  describe("Rendering – loading state", () => {
    it("should show loading indicator when isLoading is true", () => {
      renderWithProviders(<CurrentCardsSection {...defaultProps} isLoading={true} />);

      expect(screen.getByText(/ładowanie fiszek/i)).toBeInTheDocument();
    });
  });

  describe("Rendering – empty state", () => {
    it("should show empty state when cards length is 0 and not loading", () => {
      renderWithProviders(
        <CurrentCardsSection {...defaultProps} cards={[]} />
      );

      expect(screen.getByText(/ta talia nie zawiera jeszcze żadnych fiszek/i)).toBeInTheDocument();
      expect(screen.getByText(/wyszukaj i dodaj fiszki powyżej/i)).toBeInTheDocument();
    });
  });

  describe("Rendering – table state", () => {
    it("should render CurrentCardsTable when cards exist and not loading", () => {
      renderWithProviders(<CurrentCardsSection {...defaultProps} />);

      expect(screen.getByText("Card one")).toBeInTheDocument();
      expect(screen.getByText("Card two")).toBeInTheDocument();
    });
  });

  describe("User interactions – remove flow", () => {
    it("should open remove dialog when remove button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CurrentCardsSection {...defaultProps} />);

      await user.click(
        screen.getByRole("button", { name: /usuń fiszkę z talii: card one/i })
      );

      const dialog = screen.getByRole("alertdialog", { name: /usuń fiszkę z talii/i });
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveTextContent("Card one");
    });

    it("should call removeCard and onCardRemoved when confirm is clicked", async () => {
      const removeCard = vi.fn().mockResolvedValue(undefined);
      const onCardRemoved = vi.fn();
      vi.mocked(useRemoveCard).mockReturnValue({
        removeCard,
        isRemoving: false,
        removingCardId: null,
      } as unknown as UseRemoveCardReturn);

      const user = userEvent.setup();
      renderWithProviders(
        <CurrentCardsSection {...defaultProps} onCardRemoved={onCardRemoved} />
      );

      await user.click(
        screen.getByRole("button", { name: /usuń fiszkę z talii: card one/i })
      );
      await user.click(screen.getByRole("button", { name: /usuń z talii/i }));

      expect(removeCard).toHaveBeenCalledWith("id-1");
      expect(onCardRemoved).toHaveBeenCalledTimes(1);
    });
  });
});
