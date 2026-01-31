/**
 * Breadcrumbs – Unit tests
 *
 * Tests navigation links, truncation, and accessibility.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Breadcrumbs } from "./Breadcrumbs";

describe("Breadcrumbs", () => {
  describe("Rendering", () => {
    it("should render Library link and flashcard front", () => {
      renderWithProviders(<Breadcrumbs flashcardFront="What is React?" />);
      expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Biblioteka" })).toBeInTheDocument();
      expect(screen.getByRole("link")).toHaveAttribute("href", "/app/library");
      expect(screen.getByText("What is React?")).toBeInTheDocument();
    });

    it("should truncate long text with ellipsis", () => {
      const longFront =
        "This is a very long flashcard front text that exceeds the maximum length of fifty characters";
      renderWithProviders(<Breadcrumbs flashcardFront={longFront} />);
      const span = screen.getByText(/\.\.\.$/);
      expect(span).toBeInTheDocument();
      expect(span.textContent?.length).toBeLessThanOrEqual(53); // 50 + "..."
    });

    it("should not truncate short text", () => {
      renderWithProviders(<Breadcrumbs flashcardFront="Short" />);
      expect(screen.getByText("Short")).toBeInTheDocument();
      expect(screen.queryByText(/\.\.\.$/)).not.toBeInTheDocument();
    });

    it("should set title attribute for full text on truncated content", () => {
      const longFront = "A".repeat(60);
      renderWithProviders(<Breadcrumbs flashcardFront={longFront} />);
      const span = screen.getByTitle(longFront);
      expect(span).toBeInTheDocument();
    });
  });
});
