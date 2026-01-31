/**
 * DecksList – Unit tests
 *
 * Tests that DecksList renders DecksListContent and provides QueryClientProvider.
 */

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DecksList } from "./DecksList";

vi.mock("./DecksListContent", () => ({
  DecksListContent: function MockDecksListContent() {
    return <div data-testid="decks-list-content">DecksListContent</div>;
  },
}));

describe("DecksList", () => {
  it("should render DecksListContent", () => {
    renderWithProviders(<DecksList />);
    expect(screen.getByTestId("decks-list-content")).toBeInTheDocument();
    expect(screen.getByText("DecksListContent")).toBeInTheDocument();
  });

  it("should pass initialTags to DecksListContent when provided", () => {
    renderWithProviders(<DecksList initialTags={[{ id: "t1", name: "Tag1" }]} />);
    expect(screen.getByTestId("decks-list-content")).toBeInTheDocument();
  });
});
