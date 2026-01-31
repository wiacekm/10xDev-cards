/**
 * GenerationForm – Unit tests
 *
 * Tests rendering, validation (BVA), submit callback, disabled state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { fireEvent } from "@testing-library/react";
import { GenerationForm } from "./GenerationForm";
import { FORM_CONSTRAINTS } from "./types";

describe("GenerationForm", () => {
  const defaultProps = {
    onSubmit: vi.fn(),
    isGenerating: false,
    isDisabled: false,
    availableTags: [],
  };

  describe("Rendering", () => {
    it("should render form with Source Text label and textarea", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByLabelText(/Source Text/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/Paste the text/i)).toBeInTheDocument();
    });

    it("should render character count", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByText(/0 \/ 50,000 characters/i)).toBeInTheDocument();
    });

    it("should render Language selector", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByLabelText(/Language/i)).toBeInTheDocument();
    });

    it("should render Number of Cards slider", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByText("Number of Cards")).toBeInTheDocument();
      expect(document.getElementById("count")).toBeInTheDocument();
    });

    it("should render Generate button", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Generate/i })).toBeInTheDocument();
    });

    it("should disable submit when text is too short", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Generate/i })).toBeDisabled();
    });
  });

  describe("Validation", () => {
    it("should enable submit when text meets minimum length", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      const textarea = screen.getByLabelText(/Source Text/i);
      fireEvent.change(textarea, {
        target: { value: "a".repeat(FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH) },
      });

      expect(screen.getByRole("button", { name: /Generate/i })).not.toBeDisabled();
    });

    it("should show validation error when text exceeds max length", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      const textarea = screen.getByLabelText(/Source Text/i);
      fireEvent.change(textarea, { target: { value: "a".repeat(FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH + 1) } });

      expect(screen.getByText(/Maximum/i)).toBeInTheDocument();
    });

    it("should display count in button when valid", () => {
      renderWithProviders(<GenerationForm {...defaultProps} />);
      const textarea = screen.getByLabelText(/Source Text/i);
      fireEvent.change(textarea, { target: { value: "a".repeat(100) } });

      expect(screen.getByRole("button", { name: /Generate 5 Flashcard/i })).toBeInTheDocument();
    });
  });

  describe("Form submission", () => {
    it("should call onSubmit with form data when valid form is submitted", async () => {
      const onSubmit = vi.fn();
      renderWithProviders(<GenerationForm {...defaultProps} onSubmit={onSubmit} />);

      const textarea = screen.getByLabelText(/Source Text/i);
      const validText = "a".repeat(100);
      fireEvent.change(textarea, { target: { value: validText } });

      await userEvent.click(screen.getByRole("button", { name: /Generate/i }));

      expect(onSubmit).toHaveBeenCalledTimes(1);
      const [payload] = onSubmit.mock.calls[0];
      expect(payload.inputText).toHaveLength(100);
      expect(payload.inputText).toBe(validText);
      expect(payload.language).toBe("en");
      expect(payload.count).toBe(5);
      expect(payload.selectedTagIds).toEqual([]);
    });

    it("should show Generating... when isGenerating is true", () => {
      renderWithProviders(<GenerationForm {...defaultProps} isGenerating={true} />);
      expect(screen.getByRole("button", { name: /Generating/i })).toBeInTheDocument();
    });

    it("should show disabled hint when isDisabled", () => {
      renderWithProviders(<GenerationForm {...defaultProps} isDisabled={true} />);
      expect(screen.getByText(/Generation is disabled/i)).toBeInTheDocument();
    });
  });
});
