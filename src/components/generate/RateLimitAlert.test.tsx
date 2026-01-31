/**
 * RateLimitAlert – Unit tests
 *
 * Tests different type messages (tokens, generations, both) and countdown display.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { RateLimitAlert } from "./RateLimitAlert";

const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

describe("RateLimitAlert", () => {
  describe("Rendering", () => {
    it("should render Daily Limit Reached title", () => {
      renderWithProviders(<RateLimitAlert resetAt={resetAt} type="tokens" />);
      expect(screen.getByText("Daily Limit Reached")).toBeInTheDocument();
    });

    it("should display tokens message when type is tokens", () => {
      renderWithProviders(<RateLimitAlert resetAt={resetAt} type="tokens" />);
      expect(screen.getByText(/You have used all your daily tokens/i)).toBeInTheDocument();
    });

    it("should display generations message when type is generations", () => {
      renderWithProviders(<RateLimitAlert resetAt={resetAt} type="generations" />);
      expect(screen.getByText(/You have reached your daily generation limit/i)).toBeInTheDocument();
    });

    it("should display both message when type is both", () => {
      renderWithProviders(<RateLimitAlert resetAt={resetAt} type="both" />);
      expect(screen.getByText(/You have reached your daily usage limits/i)).toBeInTheDocument();
    });

    it("should display countdown section", () => {
      renderWithProviders(<RateLimitAlert resetAt={resetAt} type="tokens" />);
      expect(screen.getByText(/Your limits will reset in:/i)).toBeInTheDocument();
    });
  });
});
