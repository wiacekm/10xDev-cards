/**
 * EmptyState – Unit tests
 *
 * Tests no-flashcards vs no-results variant, CTA link/button, and accessibility.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  describe("Variant: no-flashcards", () => {
    it("should render title and description for no-flashcards", () => {
      renderWithProviders(<EmptyState variant="no-flashcards" />);
      expect(screen.getByRole("heading", { name: "Twoja biblioteka jest pusta" })).toBeInTheDocument();
      expect(
        screen.getByText(/Nie masz jeszcze żadnych fiszek. Wygeneruj nowe fiszki z pomocą AI lub utwórz je ręcznie/i)
      ).toBeInTheDocument();
    });

    it("should show link to generate page", () => {
      renderWithProviders(<EmptyState variant="no-flashcards" />);
      const link = screen.getByRole("link", { name: /Generuj fiszki z AI/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/app/generate");
    });
  });

  describe("Variant: no-results", () => {
    it("should render title and description for no-results", () => {
      renderWithProviders(<EmptyState variant="no-results" />);
      expect(screen.getByRole("heading", { name: "Brak wyników" })).toBeInTheDocument();
      expect(
        screen.getByText(/Nie znaleziono fiszek pasujących do wybranych filtrów/i)
      ).toBeInTheDocument();
    });

    it("should show clear filters button when onClearFilters is provided", async () => {
      const onClearFilters = vi.fn();
      renderWithProviders(<EmptyState variant="no-results" onClearFilters={onClearFilters} />);
      const button = screen.getByRole("button", { name: /Wyczyść filtry/i });
      expect(button).toBeInTheDocument();
      await userEvent.click(button);
      expect(onClearFilters).toHaveBeenCalledTimes(1);
    });

    it("should not show clear filters button when onClearFilters is not provided", () => {
      renderWithProviders(<EmptyState variant="no-results" />);
      expect(screen.queryByRole("button", { name: /Wyczyść filtry/i })).not.toBeInTheDocument();
    });
  });
});
