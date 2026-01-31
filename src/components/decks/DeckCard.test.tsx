/**
 * DeckCard – Unit tests
 *
 * Tests rendering (name, type badge, description, card count), dropdown actions, and Start learning button state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeckCard } from "./DeckCard";
import type { DeckListItemDTO } from "./types";

const createDeck = (overrides: Partial<DeckListItemDTO> = {}): DeckListItemDTO => ({
  id: "deck-1",
  name: "Test Deck",
  description: "A test deck description",
  type: "manual",
  card_count: 5,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

describe("DeckCard", () => {
  const defaultCallbacks = {
    onStartLearning: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onViewDetails: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render deck name as button", () => {
      const deck = createDeck({ name: "My Deck" });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByRole("button", { name: /Zobacz szczegóły talii My Deck/i })).toHaveTextContent("My Deck");
    });

    it("should render type badge for manual deck", () => {
      const deck = createDeck({ type: "manual" });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("Ręczna")).toBeInTheDocument();
    });

    it("should render type badge for dynamic deck", () => {
      const deck = createDeck({ type: "dynamic" });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("Dynamiczna")).toBeInTheDocument();
    });

    it("should render description when present", () => {
      const deck = createDeck({ description: "Short desc" });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("Short desc")).toBeInTheDocument();
    });

    it("should render 'Brak opisu' when description is null", () => {
      const deck = createDeck({ description: null });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("Brak opisu")).toBeInTheDocument();
    });

    it("should show archived label when deck is archived", () => {
      const deck = createDeck({ is_archived: true });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("(zarchiwizowana)")).toBeInTheDocument();
    });

    it("should show card count singular (1 karta)", () => {
      const deck = createDeck({ card_count: 1 });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("1 karta")).toBeInTheDocument();
    });

    it("should show card count plural (5 kart)", () => {
      const deck = createDeck({ card_count: 5 });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByText("5 kart")).toBeInTheDocument();
    });

    it("should render Start learning button", () => {
      const deck = createDeck({ card_count: 1 });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByRole("button", { name: /Rozpocznij naukę talii/i })).toBeInTheDocument();
    });

    it("should disable Start learning when card_count is 0", () => {
      const deck = createDeck({ card_count: 0 });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByRole("button", { name: /Rozpocznij naukę talii/i })).toBeDisabled();
    });

    it("should disable Start learning when deck is archived", () => {
      const deck = createDeck({ card_count: 5, is_archived: true });
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} />);
      expect(screen.getByRole("button", { name: /Rozpocznij naukę talii/i })).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onViewDetails when deck name is clicked", async () => {
      const deck = createDeck();
      const onViewDetails = vi.fn();
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} onViewDetails={onViewDetails} />);
      await userEvent.click(screen.getByRole("button", { name: /Zobacz szczegóły talii Test Deck/i }));
      expect(onViewDetails).toHaveBeenCalledTimes(1);
    });

    it("should call onViewDetails when View details menu item is clicked", async () => {
      const deck = createDeck();
      const onViewDetails = vi.fn();
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} onViewDetails={onViewDetails} />);
      await userEvent.click(screen.getByRole("button", { name: /Opcje dla talii Test Deck/i }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Zobacz szczegóły/i }));
      expect(onViewDetails).toHaveBeenCalledTimes(1);
    });

    it("should call onEdit when Edit menu item is clicked", async () => {
      const deck = createDeck();
      const onEdit = vi.fn();
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} onEdit={onEdit} />);
      await userEvent.click(screen.getByRole("button", { name: /Opcje dla talii Test Deck/i }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Edytuj/i }));
      expect(onEdit).toHaveBeenCalledTimes(1);
    });

    it("should call onDelete when Delete menu item is clicked", async () => {
      const deck = createDeck();
      const onDelete = vi.fn();
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} onDelete={onDelete} />);
      await userEvent.click(screen.getByRole("button", { name: /Opcje dla talii Test Deck/i }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Usuń/i }));
      expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it("should call onStartLearning when Start learning button is clicked", async () => {
      const deck = createDeck({ card_count: 3 });
      const onStartLearning = vi.fn();
      renderWithProviders(<DeckCard deck={deck} {...defaultCallbacks} onStartLearning={onStartLearning} />);
      await userEvent.click(screen.getByRole("button", { name: /Rozpocznij naukę talii Test Deck/i }));
      expect(onStartLearning).toHaveBeenCalledTimes(1);
    });
  });
});
