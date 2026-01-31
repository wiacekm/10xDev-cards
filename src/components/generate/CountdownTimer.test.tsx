/**
 * CountdownTimer – Unit tests
 *
 * Tests format display (hours, minutes, seconds, "Now") and interval updates.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { CountdownTimer } from "./CountdownTimer";

describe("CountdownTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should display Now when resetAt is in the past", () => {
    const pastDate = new Date(Date.now() - 1000).toISOString();
    renderWithProviders(<CountdownTimer resetAt={pastDate} />);
    expect(screen.getByText(/Resets in Now/i)).toBeInTheDocument();
  });

  it("should display seconds when less than 1 minute remaining", () => {
    const futureDate = new Date(Date.now() + 30 * 1000).toISOString();
    renderWithProviders(<CountdownTimer resetAt={futureDate} />);
    expect(screen.getByText(/Resets in \d+s/i)).toBeInTheDocument();
  });

  it("should display minutes and seconds when less than 1 hour remaining", () => {
    const futureDate = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    renderWithProviders(<CountdownTimer resetAt={futureDate} />);
    expect(screen.getByText(/Resets in \d+m \d+s/i)).toBeInTheDocument();
  });

  it("should display hours and minutes when more than 1 hour remaining", () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    renderWithProviders(<CountdownTimer resetAt={futureDate} />);
    expect(screen.getByText(/Resets in \d+h \d+m/i)).toBeInTheDocument();
  });

  it("should display countdown in readable format", () => {
    const futureDate = new Date(Date.now() + 65 * 1000).toISOString();
    renderWithProviders(<CountdownTimer resetAt={futureDate} />);
    expect(screen.getByText(/Resets in \d+m \d+s/i)).toBeInTheDocument();
  });
});
