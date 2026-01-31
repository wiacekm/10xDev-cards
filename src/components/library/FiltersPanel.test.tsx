/**
 * FiltersPanel – Unit tests
 *
 * Tests region role, filter controls presence, clear button visibility and callback.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FiltersPanel } from "./FiltersPanel";
import type { FlashcardsFilterState } from "./types";

const defaultFilters: FlashcardsFilterState = {
  q: "",
  tags: [],
  deck_id: null,
  state: "all",
  archived: false,
  sort: "created_at:desc",
  page: 1,
};

const mockTags = [{ id: "tag-1", name: "JS" }];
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
];

describe("FiltersPanel", () => {
  describe("Rendering", () => {
    it("should render with role search and aria-label", () => {
      renderWithProviders(
        <FiltersPanel
          filters={defaultFilters}
          onFiltersChange={vi.fn()}
          availableTags={mockTags}
          availableDecks={mockDecks}
          onClearFilters={vi.fn()}
        />
      );
      expect(screen.getByRole("search", { name: "Filtry fiszek" })).toBeInTheDocument();
    });

    it("should render TagsFilter, DeckFilter, StateFilter, ArchivedToggle", () => {
      renderWithProviders(
        <FiltersPanel
          filters={defaultFilters}
          onFiltersChange={vi.fn()}
          availableTags={mockTags}
          availableDecks={mockDecks}
          onClearFilters={vi.fn()}
        />
      );
      expect(screen.getByRole("combobox", { name: "Wybierz tagi" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Filtruj po talii" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Filtruj po stanie" })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: /Pokaż zarchiwizowane/i })).toBeInTheDocument();
    });

    it("should not show clear filters button when no filters are active", () => {
      renderWithProviders(
        <FiltersPanel
          filters={defaultFilters}
          onFiltersChange={vi.fn()}
          availableTags={mockTags}
          availableDecks={mockDecks}
          onClearFilters={vi.fn()}
        />
      );
      expect(screen.queryByRole("button", { name: /Wyczyść wszystkie filtry/i })).not.toBeInTheDocument();
    });

    it("should show clear filters button when any filter is active", () => {
      renderWithProviders(
        <FiltersPanel
          filters={{ ...defaultFilters, tags: ["tag-1"] }}
          onFiltersChange={vi.fn()}
          availableTags={mockTags}
          availableDecks={mockDecks}
          onClearFilters={vi.fn()}
        />
      );
      expect(screen.getByRole("button", { name: "Wyczyść wszystkie filtry" })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onClearFilters when clear button is clicked", async () => {
      const onClearFilters = vi.fn();
      renderWithProviders(
        <FiltersPanel
          filters={{ ...defaultFilters, archived: true }}
          onFiltersChange={vi.fn()}
          availableTags={mockTags}
          availableDecks={mockDecks}
          onClearFilters={onClearFilters}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Wyczyść wszystkie filtry" }));
      expect(onClearFilters).toHaveBeenCalledTimes(1);
    });
  });
});
