/**
 * DeckDetail – Unit tests
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DeckDetail } from "./DeckDetail";

vi.mock("./DeckDetailContent", () => ({
  DeckDetailContent: ({ deckId }: { deckId: string }) => (
    <div data-testid="deck-detail-content">Deck: {deckId}</div>
  ),
}));

describe("DeckDetail", () => {
  it("should render DeckDetailContent with deckId", () => {
    renderWithProviders(<DeckDetail deckId="deck-123" />);
    expect(screen.getByTestId("deck-detail-content")).toBeInTheDocument();
    expect(screen.getByText("Deck: deck-123")).toBeInTheDocument();
  });
});
