import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Toaster } from "./sonner";

vi.mock("next-themes", () => ({
  useTheme: vi.fn(() => ({
    theme: "light",
    setTheme: vi.fn(),
    resolvedTheme: "light",
  })),
}));

describe("Toaster (Sonner)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("renders Toaster without crashing", () => {
      const { container } = renderWithProviders(<Toaster />);
      expect(container).toBeInTheDocument();
    });

    it("renders with custom position", () => {
      const { container } = renderWithProviders(<Toaster position="top-right" />);
      expect(container).toBeInTheDocument();
    });
  });
});
