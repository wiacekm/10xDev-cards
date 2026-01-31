/**
 * DecksHeader – Unit tests
 *
 * Tests title, create button, FiltersBar, totalCount pluralization (1 talia, 2-4 talie, 5+ talii).
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DecksHeader } from "./DecksHeader";
import { DEFAULT_DECKS_FILTERS } from "./types";

describe("DecksHeader", () => {
  const defaultProps = {
    onCreateClick: vi.fn(),
    filters: DEFAULT_DECKS_FILTERS,
    onFiltersChange: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render title and subtitle", () => {
      renderWithProviders(<DecksHeader {...defaultProps} />);
      expect(screen.getByRole("heading", { level: 1, name: "Moje Talie" })).toBeInTheDocument();
      expect(screen.getByText(/Zarządzaj swoimi taliami/i)).toBeInTheDocument();
    });

    it("should render create deck button", () => {
      renderWithProviders(<DecksHeader {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Utwórz talię/i })).toBeInTheDocument();
    });

    it("should render filters bar", () => {
      renderWithProviders(<DecksHeader {...defaultProps} />);
      expect(screen.getByRole("combobox", { name: /Filtruj po typie/i })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: /Pokaż zarchiwizowane/i })).toBeInTheDocument();
    });

    it("should not show total count when totalCount is undefined", () => {
      renderWithProviders(<DecksHeader {...defaultProps} />);
      // Count paragraph shows "N talia/talie/talii" - when undefined it is not rendered (subtitle contains "taliami")
      expect(screen.queryByText("1 talia")).not.toBeInTheDocument();
      expect(screen.queryByText("2 talie")).not.toBeInTheDocument();
    });

    it("should show '1 talia' when totalCount is 1", () => {
      renderWithProviders(<DecksHeader {...defaultProps} totalCount={1} />);
      expect(screen.getByText("1 talia")).toBeInTheDocument();
    });

    it("should show '2 talie' when totalCount is 2", () => {
      renderWithProviders(<DecksHeader {...defaultProps} totalCount={2} />);
      expect(screen.getByText("2 talie")).toBeInTheDocument();
    });

    it("should show '5 talii' when totalCount is 5", () => {
      renderWithProviders(<DecksHeader {...defaultProps} totalCount={5} />);
      expect(screen.getByText("5 talii")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onCreateClick when create button is clicked", async () => {
      const onCreateClick = vi.fn();
      renderWithProviders(<DecksHeader {...defaultProps} onCreateClick={onCreateClick} />);
      await userEvent.click(screen.getByRole("button", { name: /Utwórz talię/i }));
      expect(onCreateClick).toHaveBeenCalledTimes(1);
    });
  });
});
