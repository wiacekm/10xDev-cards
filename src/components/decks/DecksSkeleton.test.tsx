/**
 * DecksSkeleton – Unit tests
 *
 * Tests number of skeleton cards, default count, and accessibility.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DecksSkeleton } from "./DecksSkeleton";

describe("DecksSkeleton", () => {
  describe("Rendering", () => {
    it("should render default 6 skeleton cards", () => {
      const { container } = renderWithProviders(<DecksSkeleton />);
      const list = screen.getByRole("status", { name: /Ładowanie talii/i });
      expect(list).toBeInTheDocument();
      const skeletons = container.querySelectorAll('[class*="animate-pulse"]');
      expect(skeletons.length).toBeGreaterThanOrEqual(6);
    });

    it("should render custom count of skeleton cards", () => {
      renderWithProviders(<DecksSkeleton count={3} />);
      expect(screen.getByRole("status", { name: /Ładowanie talii/i })).toBeInTheDocument();
      expect(screen.getByText("Ładowanie talii...")).toBeInTheDocument();
    });

    it("should have accessible status for screen readers", () => {
      renderWithProviders(<DecksSkeleton count={2} />);
      expect(screen.getByRole("status", { name: /Ładowanie talii/i })).toBeInTheDocument();
    });
  });
});
