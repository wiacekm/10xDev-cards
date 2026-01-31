import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Label } from "./label";

describe("Label", () => {
  describe("Rendering", () => {
    it("renders label with text", () => {
      renderWithProviders(<Label>Email</Label>);
      expect(screen.getByText("Email")).toBeInTheDocument();
      expect(screen.getByText("Email")).toHaveAttribute("data-slot", "label");
    });

    it("associates with input via htmlFor", () => {
      renderWithProviders(
        <>
          <Label htmlFor="email-input">Email</Label>
          <input id="email-input" type="email" />
        </>
      );
      expect(screen.getByText("Email")).toHaveAttribute("for", "email-input");
      expect(screen.getByRole("textbox", { name: /email/i })).toHaveAttribute("id", "email-input");
    });

    it("merges custom className", () => {
      renderWithProviders(<Label className="custom-label">Label</Label>);
      expect(screen.getByText("Label")).toHaveClass("custom-label");
    });
  });

  describe("Accessibility", () => {
    it("associates label with control", () => {
      renderWithProviders(
        <>
          <Label htmlFor="my-input">My label</Label>
          <input id="my-input" />
        </>
      );
      expect(screen.getByText("My label")).toBeInTheDocument();
    });
  });
});
