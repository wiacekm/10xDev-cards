/**
 * ErrorBoundary – Unit tests
 *
 * Tests: renders children when no error, renders fallback when child throws,
 * custom fallback prop, Try Again button reset.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { ErrorBoundary } from "./ErrorBoundary";

const ThrowError = () => {
  throw new Error("Test error");
};

const NormalChild = () => <div>Normal content</div>;

describe("ErrorBoundary", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering children", () => {
    it("should render children when no error occurs", () => {
      renderWithProviders(
        <ErrorBoundary>
          <NormalChild />
        </ErrorBoundary>
      );
      expect(screen.getByText("Normal content")).toBeInTheDocument();
    });
  });

  describe("Error state", () => {
    it("should render fallback when child throws", () => {
      renderWithProviders(
        <ErrorBoundary>
          <ThrowError />
        </ErrorBoundary>
      );
      expect(screen.getByText("Something went wrong")).toBeInTheDocument();
      expect(screen.getByText(/An unexpected error occurred/i)).toBeInTheDocument();
    });

    it("should render Try Again button when child throws", () => {
      renderWithProviders(
        <ErrorBoundary>
          <ThrowError />
        </ErrorBoundary>
      );
      expect(screen.getByRole("button", { name: /Try Again/i })).toBeInTheDocument();
    });

    it("should render custom fallback when provided", () => {
      renderWithProviders(
        <ErrorBoundary fallback={<div>Custom fallback</div>}>
          <ThrowError />
        </ErrorBoundary>
      );
      expect(screen.getByText("Custom fallback")).toBeInTheDocument();
      expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
    });
  });

  describe("Reset", () => {
    it("should call reset and remain in fallback when Try Again is clicked (child still throws)", async () => {
      renderWithProviders(
        <ErrorBoundary>
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText("Something went wrong")).toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: /Try Again/i }));

      // ErrorBoundary resets state; child throws again so fallback remains visible
      expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    });

    it("should render children again after reset when child no longer throws", async () => {
      let shouldThrow = true;
      const RecoverableChild = () => {
        if (shouldThrow) throw new Error("Error");
        return <div>Recovered content</div>;
      };

      renderWithProviders(
        <ErrorBoundary>
          <RecoverableChild />
        </ErrorBoundary>
      );

      expect(screen.getByText("Something went wrong")).toBeInTheDocument();

      shouldThrow = false;
      await userEvent.click(screen.getByRole("button", { name: /Try Again/i }));

      expect(screen.getByText("Recovered content")).toBeInTheDocument();
    });
  });
});
