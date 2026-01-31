/**
 * LiveCountBadge – Unit tests
 *
 * Tests loading state, null count, and pluralization (1 karta, 2-4 karty, 5+ kart).
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { LiveCountBadge } from "./LiveCountBadge";

describe("LiveCountBadge", () => {
  describe("Rendering – loading state", () => {
    it("should show loading text when isLoading is true", () => {
      renderWithProviders(<LiveCountBadge count={null} isLoading={true} />);
      expect(screen.getByText("Liczenie...")).toBeInTheDocument();
    });
  });

  describe("Rendering – null count", () => {
    it("should show dash when count is null and not loading", () => {
      renderWithProviders(<LiveCountBadge count={null} isLoading={false} />);
      expect(screen.getByText("-")).toBeInTheDocument();
    });
  });

  describe("Rendering – count pluralization", () => {
    it("should show singular '1 karta' for count 1", () => {
      renderWithProviders(<LiveCountBadge count={1} isLoading={false} />);
      expect(screen.getByText("1 karta")).toBeInTheDocument();
    });

    it("should show '2 karty' for count 2", () => {
      renderWithProviders(<LiveCountBadge count={2} isLoading={false} />);
      expect(screen.getByText("2 karty")).toBeInTheDocument();
    });

    it("should show '4 karty' for count 4", () => {
      renderWithProviders(<LiveCountBadge count={4} isLoading={false} />);
      expect(screen.getByText("4 karty")).toBeInTheDocument();
    });

    it("should show '5 kart' for count 5", () => {
      renderWithProviders(<LiveCountBadge count={5} isLoading={false} />);
      expect(screen.getByText("5 kart")).toBeInTheDocument();
    });

    it("should show '10 kart' for count 10", () => {
      renderWithProviders(<LiveCountBadge count={10} isLoading={false} />);
      expect(screen.getByText("10 kart")).toBeInTheDocument();
    });
  });
});
