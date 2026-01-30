/**
 * Unit tests for ActivityItem component
 * Aligned with .cursor/rules/testing-unit-vitest.mdc
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ActivityItem } from "./ActivityItem";
import type { ActivityItemViewModel } from "./types";

describe("ActivityItem", () => {
  const baseItem: ActivityItemViewModel = {
    id: "act-1",
    type: "cards_added",
    label: "Dodano 5 kart do Talia słówek",
    timestamp: "",
  };

  describe("rendering", () => {
    it("renders item label in the document", () => {
      const item = { ...baseItem, timestamp: "2025-01-15T10:00:00Z" };

      render(<ActivityItem item={item} />);

      expect(screen.getByText(item.label)).toBeInTheDocument();
    });

    it("renders as a list item with expected structure", () => {
      const item = { ...baseItem, timestamp: "2025-01-15T10:00:00Z" };

      const { container } = render(<ActivityItem item={item} />);

      const li = container.querySelector("li");
      expect(li).toBeInTheDocument();
      expect(li).toHaveClass("flex", "items-center", "justify-between");
    });
  });

  describe("timestamp formatting", () => {
    const fixedNow = new Date("2025-01-15T12:00:00.000Z");

    beforeEach(() => {
      vi.useFakeTimers({ now: fixedNow });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows 'Przed chwilą' when timestamp is less than 1 minute ago", () => {
      const thirtySecondsAgo = new Date(fixedNow.getTime() - 30 * 1000);
      const item = { ...baseItem, timestamp: thirtySecondsAgo.toISOString() };

      render(<ActivityItem item={item} />);

      expect(screen.getByText("Przed chwilą")).toBeInTheDocument();
    });

    it("shows 'X min temu' when timestamp is between 1 and 60 minutes ago", () => {
      const fifteenMinutesAgo = new Date(fixedNow.getTime() - 15 * 60 * 1000);
      const item = { ...baseItem, timestamp: fifteenMinutesAgo.toISOString() };

      render(<ActivityItem item={item} />);

      expect(screen.getByText("15 min temu")).toBeInTheDocument();
    });

    it("shows 'X godz. temu' when timestamp is between 1 and 24 hours ago", () => {
      const twoHoursAgo = new Date(fixedNow.getTime() - 2 * 60 * 60 * 1000);
      const item = { ...baseItem, timestamp: twoHoursAgo.toISOString() };

      render(<ActivityItem item={item} />);

      expect(screen.getByText("2 godz. temu")).toBeInTheDocument();
    });

    it("shows 'X dni temu' when timestamp is between 1 and 7 days ago", () => {
      const threeDaysAgo = new Date(fixedNow.getTime() - 3 * 24 * 60 * 60 * 1000);
      const item = { ...baseItem, timestamp: threeDaysAgo.toISOString() };

      render(<ActivityItem item={item} />);

      expect(screen.getByText("3 dni temu")).toBeInTheDocument();
    });

    it("shows locale date when timestamp is 7 or more days ago", () => {
      const eightDaysAgo = new Date(fixedNow.getTime() - 8 * 24 * 60 * 60 * 1000);
      const item = { ...baseItem, timestamp: eightDaysAgo.toISOString() };

      render(<ActivityItem item={item} />);

      // pl-PL short date e.g. "7 sty" (same year) or "7 sty 2024" (other year)
      const dateText = screen.getByText(/^\d{1,2}\s+\w+/);
      expect(dateText).toBeInTheDocument();
    });

    it("shows 'Invalid Date' when timestamp string is unparseable (no exception)", () => {
      const item = { ...baseItem, timestamp: "not-a-valid-iso-date" };

      render(<ActivityItem item={item} />);

      expect(screen.getByText("Invalid Date")).toBeInTheDocument();
    });
  });
});
