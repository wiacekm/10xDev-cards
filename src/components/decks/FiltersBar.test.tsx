/**
 * FiltersBar – Unit tests
 *
 * Tests rendering of TypeFilter and ArchivedToggle, and onFiltersChange propagation.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FiltersBar } from "./FiltersBar";
import { DEFAULT_DECKS_FILTERS } from "./types";

describe("FiltersBar", () => {
  const defaultFilters = DEFAULT_DECKS_FILTERS;

  describe("Rendering", () => {
    it("should render type filter and archived toggle", () => {
      renderWithProviders(<FiltersBar filters={defaultFilters} onFiltersChange={vi.fn()} />);
      expect(screen.getByRole("combobox", { name: /Filtruj po typie/i })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: /Pokaż zarchiwizowane/i })).toBeInTheDocument();
    });
  });

  describe("Filter changes", () => {
    it("should call onFiltersChange with include_archived when checkbox is toggled", async () => {
      const onFiltersChange = vi.fn();
      renderWithProviders(
        <FiltersBar filters={{ ...defaultFilters, include_archived: false }} onFiltersChange={onFiltersChange} />
      );
      await userEvent.click(screen.getByRole("checkbox"));
      expect(onFiltersChange).toHaveBeenCalledWith({ include_archived: true });
    });

    it("should call onFiltersChange with type when type filter is changed", async () => {
      const onFiltersChange = vi.fn();
      renderWithProviders(<FiltersBar filters={defaultFilters} onFiltersChange={onFiltersChange} />);
      const combobox = screen.getByRole("combobox", { name: /Filtruj po typie/i });
      await userEvent.click(combobox);
      const option = await screen.findByRole("option", { name: /Ręczne/i });
      await userEvent.click(option);
      expect(onFiltersChange).toHaveBeenCalledWith({ type: "manual" });
    });
  });
});
