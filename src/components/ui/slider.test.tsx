import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Slider } from "./slider";

describe("Slider", () => {
  describe("Rendering", () => {
    it("renders slider with data-slot", () => {
      renderWithProviders(<Slider defaultValue={[50]} data-testid="slider" />);
      expect(screen.getByTestId("slider")).toHaveAttribute("data-slot", "slider");
    });

    it("renders with defaultValue", () => {
      renderWithProviders(<Slider defaultValue={[25]} data-testid="slider" />);
      expect(screen.getByTestId("slider")).toBeInTheDocument();
    });

    it("renders as disabled", () => {
      renderWithProviders(<Slider disabled defaultValue={[50]} data-testid="slider" />);
      expect(screen.getByTestId("slider")).toBeInTheDocument();
    });

    it("merges custom className", () => {
      renderWithProviders(<Slider defaultValue={[50]} className="custom-slider" data-testid="slider" />);
      expect(screen.getByTestId("slider")).toHaveClass("custom-slider");
    });
  });

  describe("Accessibility", () => {
    it("has slider role", () => {
      renderWithProviders(<Slider defaultValue={[50]} />);
      expect(screen.getByRole("slider")).toBeInTheDocument();
    });
  });
});
