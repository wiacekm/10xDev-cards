/**
 * LoadingOverlay – Unit tests
 *
 * Tests default message, custom message, and accessibility.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { LoadingOverlay } from "./LoadingOverlay";

describe("LoadingOverlay", () => {
  describe("Rendering", () => {
    it("should render with default message", () => {
      renderWithProviders(<LoadingOverlay />);
      expect(screen.getByText(/Generating flashcards... This usually takes 10-30 seconds/i)).toBeInTheDocument();
    });

    it("should render with custom message", () => {
      renderWithProviders(<LoadingOverlay message="Custom loading message" />);
      expect(screen.getByText("Custom loading message")).toBeInTheDocument();
    });

    it("should render title AI is working", () => {
      renderWithProviders(<LoadingOverlay />);
      expect(screen.getByText("AI is working...")).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have role dialog and aria-modal", () => {
      renderWithProviders(<LoadingOverlay />);
      const dialog = screen.getByRole("dialog", { hidden: true });
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute("aria-modal", "true");
    });

    it("should have aria-labelledby and aria-describedby", () => {
      renderWithProviders(<LoadingOverlay />);
      const dialog = screen.getByRole("dialog", { hidden: true });
      expect(dialog).toHaveAttribute("aria-labelledby", "loading-title");
      expect(dialog).toHaveAttribute("aria-describedby", "loading-description");
    });
  });
});
