/**
 * FlashcardsLibrary – Unit tests
 *
 * Tests that main component renders content and provides QueryClient.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { FlashcardsLibrary } from "./FlashcardsLibrary";

describe("FlashcardsLibrary", () => {
  it("should render library content with heading", () => {
    renderWithProviders(<FlashcardsLibrary />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Moja Biblioteka" })).toBeInTheDocument();
  });

  it("should render with initial tags and decks when provided", () => {
    renderWithProviders(
      <FlashcardsLibrary
        initialTags={[{ id: "t1", name: "JS" }]}
        initialDecks={[]}
      />
    );
    expect(screen.getByRole("heading", { name: "Moja Biblioteka" })).toBeInTheDocument();
  });
});
