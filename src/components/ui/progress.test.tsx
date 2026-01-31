import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Progress } from "./progress";

describe("Progress", () => {
  describe("Rendering", () => {
    it("renders progress with data-slot", () => {
      renderWithProviders(<Progress value={50} data-testid="progress" />);
      expect(screen.getByTestId("progress")).toHaveAttribute("data-slot", "progress");
    });

    it("renders with value prop", () => {
      renderWithProviders(<Progress value={75} data-testid="progress" />);
      const progress = screen.getByTestId("progress");
      const indicator = progress.querySelector("[data-slot='progress-indicator']");
      expect(indicator).toBeInTheDocument();
    });

    it("merges custom className", () => {
      renderWithProviders(<Progress value={50} className="custom-progress" data-testid="progress" />);
      expect(screen.getByTestId("progress")).toHaveClass("custom-progress");
    });
  });
});
