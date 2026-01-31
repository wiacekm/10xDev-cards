/**
 * FlashcardsSkeleton – Unit tests
 *
 * Tests table structure, header cells, and skeleton row count.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { FlashcardsSkeleton } from "./FlashcardsSkeleton";

describe("FlashcardsSkeleton", () => {
  describe("Rendering", () => {
    it("should render a table with header", () => {
      renderWithProviders(<FlashcardsSkeleton />);
      const table = screen.getByRole("table");
      expect(table).toBeInTheDocument();
    });

    it("should render table header row", () => {
      renderWithProviders(<FlashcardsSkeleton />);
      const headerRow = screen.getAllByRole("row")[0];
      expect(headerRow).toBeInTheDocument();
    });

    it("should render 10 skeleton rows in table body", () => {
      renderWithProviders(<FlashcardsSkeleton />);
      const rows = screen.getAllByRole("row");
      // 1 header row + 10 body rows
      expect(rows.length).toBe(11);
    });
  });
});
