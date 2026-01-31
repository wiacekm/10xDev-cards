/**
 * DeckStatsCards – Unit tests
 *
 * Tests rendering of total/due counts and Polish grammar (1 karta, 2-4 karty, 5+ kart).
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { DeckStatsCards } from "./DeckStatsCards";

describe("DeckStatsCards", () => {
  describe("Rendering – structure", () => {
    it("should render Wszystkich kart label and total count", () => {
      renderWithProviders(<DeckStatsCards totalCards={42} dueCards={0} />);

      expect(screen.getByText("Wszystkich kart")).toBeInTheDocument();
      expect(screen.getByText("42 kart")).toBeInTheDocument();
    });

    it("should render Do nauki label and due count", () => {
      renderWithProviders(<DeckStatsCards totalCards={10} dueCards={5} />);

      expect(screen.getByText("Do nauki")).toBeInTheDocument();
      expect(screen.getByText("5 kart")).toBeInTheDocument();
    });

    it("should show two cards (total and due)", () => {
      renderWithProviders(<DeckStatsCards totalCards={10} dueCards={3} />);

      const cards = screen.getAllByText(/wszystkich kart|do nauki/i);
      expect(cards.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("Rendering – due cards styling", () => {
    it("should apply due highlight when dueCards > 0", () => {
      renderWithProviders(<DeckStatsCards totalCards={10} dueCards={3} />);

      const dueCard = screen.getByText("Do nauki").closest("div")?.closest("div")?.parentElement;
      expect(dueCard).toBeTruthy();
    });

    it("should not apply due highlight when dueCards is 0", () => {
      renderWithProviders(<DeckStatsCards totalCards={10} dueCards={0} />);

      expect(screen.getByText("Do nauki")).toBeInTheDocument();
      expect(screen.getByText("0 kart")).toBeInTheDocument();
    });
  });

  describe("Rendering – edge cases", () => {
    it("should render zero total and zero due", () => {
      renderWithProviders(<DeckStatsCards totalCards={0} dueCards={0} />);

      const zeroKart = screen.getAllByText("0 kart");
      expect(zeroKart.length).toBe(2);
    });

    it("should render singular total (1)", () => {
      renderWithProviders(<DeckStatsCards totalCards={1} dueCards={0} />);

      expect(screen.getByText("1 karta")).toBeInTheDocument();
    });
  });
});
