/**
 * DeckDetailHeader – Unit tests
 *
 * Tests rendering (breadcrumb, title, type badge, edit button, description) and onEditClick.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeckDetailHeader } from "./DeckDetailHeader";
import type { DeckDetailDTO } from "./types";

const createDeck = (overrides: Partial<DeckDetailDTO> = {}): DeckDetailDTO => ({
  id: "deck-1",
  name: "My Deck",
  description: "A test deck",
  type: "manual",
  card_count: 10,
  due_count: 3,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

describe("DeckDetailHeader", () => {
  describe("Rendering – structure", () => {
    it("should render breadcrumb with Talie and deck name", () => {
      const deck = createDeck({ name: "Test Deck" });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByRole("navigation", { name: /breadcrumb/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^talie$/i })).toHaveAttribute("href", "/app/decks");
      expect(screen.getByRole("heading", { level: 1, name: "Test Deck" })).toBeInTheDocument();
    });

    it("should render deck name as heading", () => {
      const deck = createDeck({ name: "My Deck" });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByRole("heading", { level: 1, name: "My Deck" })).toBeInTheDocument();
    });

    it("should render edit button with aria-label", () => {
      const deck = createDeck();
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByRole("button", { name: /edytuj talię/i })).toBeInTheDocument();
    });

    it("should render type badge for manual deck", () => {
      const deck = createDeck({ type: "manual" });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByText("Ręczna")).toBeInTheDocument();
    });

    it("should render type badge for dynamic deck", () => {
      const deck = createDeck({ type: "dynamic" });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByText("Dynamiczna")).toBeInTheDocument();
    });

    it("should render description when present", () => {
      const deck = createDeck({ description: "My description" });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.getByText("My description")).toBeInTheDocument();
    });

    it("should not render description when null", () => {
      const deck = createDeck({ description: null });
      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={vi.fn()} />);

      expect(screen.queryByText("My description")).not.toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onEditClick when edit button is clicked", async () => {
      const onEditClick = vi.fn();
      const deck = createDeck();
      const user = userEvent.setup();

      renderWithProviders(<DeckDetailHeader deck={deck} onEditClick={onEditClick} />);

      await user.click(screen.getByRole("button", { name: /edytuj talię/i }));

      expect(onEditClick).toHaveBeenCalledTimes(1);
    });
  });
});
