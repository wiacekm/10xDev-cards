/**
 * LimitsWidget – Unit tests
 *
 * Tests loading skeleton, error state with retry, limits display, refresh button.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { LimitsWidget } from "./LimitsWidget";

const createMockLimits = () => ({
  tokens: { used: 5000, limit: 10000, remaining: 5000 },
  generations: { used: 3, limit: 10, remaining: 7 },
  reset_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
});

describe("LimitsWidget", () => {
  describe("Loading state", () => {
    it("should render skeleton when isLoading and no limits", () => {
      renderWithProviders(<LimitsWidget limits={null} isLoading={true} onRefresh={vi.fn()} />);
      expect(screen.queryByText("Daily Limits")).not.toBeInTheDocument();
    });
  });

  describe("Error state", () => {
    it("should render error message when limits is null and not loading", () => {
      renderWithProviders(<LimitsWidget limits={null} isLoading={false} onRefresh={vi.fn()} />);
      expect(screen.getByText(/Unable to load limits/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    });

    it("should call onRefresh when Retry button is clicked", async () => {
      const onRefresh = vi.fn();
      renderWithProviders(<LimitsWidget limits={null} isLoading={false} onRefresh={onRefresh} />);
      await userEvent.click(screen.getByRole("button", { name: /Retry/i }));
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  describe("Success state", () => {
    it("should render Daily Limits title", () => {
      renderWithProviders(<LimitsWidget limits={createMockLimits()} isLoading={false} onRefresh={vi.fn()} />);
      expect(screen.getByText("Daily Limits")).toBeInTheDocument();
    });

    it("should display tokens usage", () => {
      renderWithProviders(<LimitsWidget limits={createMockLimits()} isLoading={false} onRefresh={vi.fn()} />);
      expect(screen.getByText(/5\.0K \/ 10\.0K/)).toBeInTheDocument();
    });

    it("should display generations usage", () => {
      renderWithProviders(<LimitsWidget limits={createMockLimits()} isLoading={false} onRefresh={vi.fn()} />);
      expect(screen.getByText(/3 \/ 10/)).toBeInTheDocument();
    });

    it("should call onRefresh when refresh button is clicked", async () => {
      const onRefresh = vi.fn();
      renderWithProviders(<LimitsWidget limits={createMockLimits()} isLoading={false} onRefresh={onRefresh} />);
      await userEvent.click(screen.getByRole("button", { name: /Refresh limits/i }));
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it("should show warning when near limits (>= 90%)", () => {
      const limits = createMockLimits();
      limits.tokens = { used: 9500, limit: 10000, remaining: 500 };
      renderWithProviders(<LimitsWidget limits={limits} isLoading={false} onRefresh={vi.fn()} />);
      expect(screen.getByText(/You are approaching your daily limit/i)).toBeInTheDocument();
    });
  });
});
