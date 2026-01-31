import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  describe("Rendering", () => {
    it("renders skeleton div with data-slot", () => {
      renderWithProviders(<Skeleton data-testid="skeleton" />);
      expect(screen.getByTestId("skeleton")).toHaveAttribute("data-slot", "skeleton");
    });

    it("merges custom className", () => {
      renderWithProviders(<Skeleton className="custom-skeleton" data-testid="skeleton" />);
      expect(screen.getByTestId("skeleton")).toHaveClass("custom-skeleton");
    });
  });
});
