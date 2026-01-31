import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { Input } from "./input";

describe("Input", () => {
  describe("Rendering", () => {
    it("renders input with placeholder", () => {
      renderWithProviders(<Input placeholder="Enter text" />);
      expect(screen.getByPlaceholderText("Enter text")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Enter text")).toHaveAttribute("data-slot", "input");
    });

    it("renders without explicit type when not specified (defaults to text in HTML)", () => {
      renderWithProviders(<Input data-testid="input" />);
      const input = screen.getByTestId("input");
      const type = input.getAttribute("type");
      expect(type === null || type === "text").toBe(true);
    });

    it("renders with type password", () => {
      renderWithProviders(<Input type="password" data-testid="input" />);
      expect(screen.getByTestId("input")).toHaveAttribute("type", "password");
    });

    it("renders as disabled", () => {
      renderWithProviders(<Input disabled data-testid="input" />);
      expect(screen.getByTestId("input")).toBeDisabled();
    });

    it("merges custom className", () => {
      renderWithProviders(<Input className="custom-input" data-testid="input" />);
      expect(screen.getByTestId("input")).toHaveClass("custom-input");
    });
  });

  describe("Interactions", () => {
    it("accepts user input", async () => {
      const user = userEvent.setup();
      renderWithProviders(<Input data-testid="input" />);
      await user.type(screen.getByTestId("input"), "Hello");
      expect(screen.getByTestId("input")).toHaveValue("Hello");
    });

    it("calls onChange when value changes", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderWithProviders(<Input data-testid="input" onChange={onChange} />);
      await user.type(screen.getByTestId("input"), "a");
      expect(onChange).toHaveBeenCalled();
    });
  });

  describe("Accessibility", () => {
    it("supports aria-label", () => {
      renderWithProviders(<Input aria-label="Search" />);
      expect(screen.getByRole("textbox", { name: /search/i })).toBeInTheDocument();
    });

    it("supports aria-invalid", () => {
      renderWithProviders(<Input aria-invalid data-testid="input" />);
      expect(screen.getByTestId("input")).toHaveAttribute("aria-invalid", "true");
    });
  });
});
