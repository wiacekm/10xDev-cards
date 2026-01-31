/**
 * FlashcardForm – Unit tests
 *
 * Tests form structure, field rendering, and onFieldChange callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FlashcardForm } from "./FlashcardForm";

const defaultFormState = {
  front: "Question?",
  back: "Answer",
  tag_ids: [] as string[],
  deck_ids: [] as string[],
};

describe("FlashcardForm", () => {
  const defaultProps = {
    formState: defaultFormState,
    errors: {},
    onFieldChange: vi.fn(),
    isLoading: false,
    availableTags: [],
  };

  describe("Rendering", () => {
    it("should render front and back MarkdownEditors", () => {
      renderWithProviders(<FlashcardForm {...defaultProps} />);
      expect(screen.getByRole("textbox", { name: /Przód fiszki/i })).toBeInTheDocument();
      expect(screen.getByRole("textbox", { name: /Tył fiszki/i })).toBeInTheDocument();
    });

    it("should render TagSelector", () => {
      renderWithProviders(<FlashcardForm {...defaultProps} />);
      expect(screen.getByText("Tagi")).toBeInTheDocument();
    });

    it("should display form values", () => {
      renderWithProviders(<FlashcardForm {...defaultProps} />);
      expect(screen.getByRole("textbox", { name: /Przód fiszki/i })).toHaveValue("Question?");
      expect(screen.getByRole("textbox", { name: /Tył fiszki/i })).toHaveValue("Answer");
    });

    it("should display tag_ids error when present", () => {
      renderWithProviders(
        <FlashcardForm
          {...defaultProps}
          errors={{ tag_ids: "Please select at least one tag" }}
        />
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Please select at least one tag");
    });

    it("should pass availableTags to TagSelector", async () => {
      const tags = [{ id: "1", name: "JS", is_active: true, created_at: "2024-01-01" }];
      renderWithProviders(<FlashcardForm {...defaultProps} availableTags={tags} />);
      await userEvent.click(screen.getByRole("combobox"));
      expect(screen.getByText("JS")).toBeInTheDocument();
    });
  });

  describe("Form submission", () => {
    it("should prevent default on form submit", () => {
      const { container } = renderWithProviders(<FlashcardForm {...defaultProps} />);
      const form = container.querySelector("form");
      expect(form).toBeInTheDocument();
      const submitEvent = new Event("submit", { bubbles: true, cancelable: true });
      form?.dispatchEvent(submitEvent);
      expect(submitEvent.defaultPrevented).toBe(true);
    });
  });
});
