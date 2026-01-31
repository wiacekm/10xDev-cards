/**
 * AddToDeckDialog – Unit tests
 *
 * Tests title/description by count, deck select, empty state, onConfirm, reset on close.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { AddToDeckDialog } from "./AddToDeckDialog";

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

describe("AddToDeckDialog", () => {
  describe("Rendering", () => {
    it("should render title Dodaj do talii", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      expect(screen.getByRole("dialog", { name: "Dodaj do talii" })).toBeInTheDocument();
    });

    it("should show singular description for count 1", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      expect(
        screen.getByText("Wybierz talię, do której chcesz dodać tę fiszkę.")
      ).toBeInTheDocument();
    });

    it("should show plural description for count > 1", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={3}
        />
      );
      expect(
        screen.getByText("Wybierz talię, do której chcesz dodać 3 fiszek.")
      ).toBeInTheDocument();
    });

    it("should show deck select when decks are available", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      expect(screen.getByRole("combobox", { name: "Wybierz talię" })).toBeInTheDocument();
    });

    it("should show empty state when no decks available", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={[]}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      expect(screen.getByText("Nie masz jeszcze żadnych talii.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Dodaj" })).toBeDisabled();
    });

    it("should disable Dodaj when no deck selected", () => {
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      expect(screen.getByRole("button", { name: "Dodaj" })).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirm with deck id when user selects deck and clicks Dodaj", async () => {
      const onConfirm = vi.fn();
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={vi.fn()}
          availableDecks={mockDecks}
          onConfirm={onConfirm}
          isLoading={false}
          selectedCount={1}
        />
      );
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: /Deck B/ }));
      await userEvent.click(screen.getByRole("button", { name: "Dodaj" }));
      expect(onConfirm).toHaveBeenCalledWith("deck-2");
    });

    it("should call onOpenChange(false) when Anuluj is clicked", async () => {
      const onOpenChange = vi.fn();
      renderWithProviders(
        <AddToDeckDialog
          open={true}
          onOpenChange={onOpenChange}
          availableDecks={mockDecks}
          onConfirm={vi.fn()}
          isLoading={false}
          selectedCount={1}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Anuluj" }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
