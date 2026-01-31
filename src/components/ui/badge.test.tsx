import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Badge } from "./badge";

describe("Badge", () => {
  describe("Rendering", () => {
    it("should render with default variant", () => {
      renderWithProviders(<Badge>Badge</Badge>);
      const badge = screen.getByText("Badge");
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveAttribute("data-slot", "badge");
      expect(badge.tagName).toBe("SPAN");
    });

    it("should render with different variants", () => {
      const { rerender } = renderWithProviders(<Badge variant="default">Default</Badge>);
      expect(screen.getByText("Default")).toBeInTheDocument();

      rerender(<Badge variant="secondary">Secondary</Badge>);
      expect(screen.getByText("Secondary")).toBeInTheDocument();

      rerender(<Badge variant="destructive">Destructive</Badge>);
      expect(screen.getByText("Destructive")).toBeInTheDocument();

      rerender(<Badge variant="outline">Outline</Badge>);
      expect(screen.getByText("Outline")).toBeInTheDocument();

      rerender(<Badge variant="ghost">Ghost</Badge>);
      expect(screen.getByText("Ghost")).toBeInTheDocument();

      rerender(<Badge variant="link">Link</Badge>);
      expect(screen.getByText("Link")).toBeInTheDocument();
    });

    it("should render with custom className", () => {
      renderWithProviders(<Badge className="custom-badge">Custom</Badge>);
      const badge = screen.getByText("Custom");
      expect(badge).toHaveClass("custom-badge");
    });

    it("should render as child when asChild is true", () => {
      renderWithProviders(
        <Badge asChild>
          <a href="/test">Link Badge</a>
        </Badge>
      );
      const link = screen.getByRole("link", { name: /link badge/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/test");
    });

    it("should have data-variant attribute", () => {
      renderWithProviders(
        <Badge variant="destructive" data-testid="badge">
          Badge
        </Badge>
      );
      const badge = screen.getByTestId("badge");
      expect(badge).toHaveAttribute("data-variant", "destructive");
    });
  });
});
