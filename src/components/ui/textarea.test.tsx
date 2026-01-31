import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { Textarea } from "./textarea";

describe("Textarea", () => {
  describe("Rendering", () => {
    it("should render textarea", () => {
      renderWithProviders(<Textarea placeholder="Enter description" />);
      const textarea = screen.getByPlaceholderText("Enter description");
      expect(textarea).toBeInTheDocument();
      expect(textarea).toHaveAttribute("data-slot", "textarea");
      expect(textarea.tagName).toBe("TEXTAREA");
    });

    it("should render as disabled", () => {
      renderWithProviders(<Textarea disabled data-testid="textarea" />);
      const textarea = screen.getByTestId("textarea");
      expect(textarea).toBeDisabled();
    });

    it("should merge custom className", () => {
      renderWithProviders(<Textarea className="custom-textarea" data-testid="textarea" />);
      const textarea = screen.getByTestId("textarea");
      expect(textarea).toHaveClass("custom-textarea");
    });

    it("should render with default value", () => {
      renderWithProviders(<Textarea defaultValue="Initial text" data-testid="textarea" />);
      const textarea = screen.getByTestId("textarea");
      expect(textarea).toHaveValue("Initial text");
    });
  });

  describe("Interactions", () => {
    it("should accept user input", async () => {
      const user = userEvent.setup();
      renderWithProviders(<Textarea data-testid="textarea" />);
      const textarea = screen.getByTestId("textarea");
      await user.type(textarea, "Hello world");
      expect(textarea).toHaveValue("Hello world");
    });
  });

  describe("Accessibility", () => {
    it("should support aria-label", () => {
      renderWithProviders(<Textarea aria-label="Description" />);
      const textarea = screen.getByRole("textbox", { name: /description/i });
      expect(textarea).toBeInTheDocument();
    });
  });
});
