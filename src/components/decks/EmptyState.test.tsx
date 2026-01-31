/**
 * EmptyState – Unit tests
 *
 * Tests no-decks vs no-results variant, CTA button visibility, and accessibility.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  describe("Variant: no-decks", () => {
    it("should render title and description for no-decks", () => {
      renderWithProviders(<EmptyState variant="no-decks" />);
      expect(screen.getByRole("status", { name: "Brak talii" })).toBeInTheDocument();
      expect(screen.getByText("Brak talii")).toBeInTheDocument();
      expect(
        screen.getByText(/Nie masz jeszcze żadnych talii. Utwórz swoją pierwszą talię/i)
      ).toBeInTheDocument();
    });

    it("should show create button when onCreateClick is provided", async () => {
      const onCreateClick = vi.fn();
      renderWithProviders(<EmptyState variant="no-decks" onCreateClick={onCreateClick} />);
      const button = screen.getByRole("button", { name: /Utwórz pierwszą talię/i });
      expect(button).toBeInTheDocument();
      await userEvent.click(button);
      expect(onCreateClick).toHaveBeenCalledTimes(1);
    });

    it("should not show create button when onCreateClick is not provided", () => {
      renderWithProviders(<EmptyState variant="no-decks" />);
      expect(screen.queryByRole("button", { name: /Utwórz pierwszą talię/i })).not.toBeInTheDocument();
    });
  });

  describe("Variant: no-results", () => {
    it("should render title and description for no-results", () => {
      renderWithProviders(<EmptyState variant="no-results" />);
      expect(screen.getByRole("status", { name: "Nie znaleziono talii" })).toBeInTheDocument();
      expect(screen.getByText("Nie znaleziono talii")).toBeInTheDocument();
      expect(
        screen.getByText(/Brak talii pasujących do wybranych filtrów/i)
      ).toBeInTheDocument();
    });

    it("should not show create button for no-results even when onCreateClick is provided", () => {
      renderWithProviders(<EmptyState variant="no-results" onCreateClick={vi.fn()} />);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });
});
