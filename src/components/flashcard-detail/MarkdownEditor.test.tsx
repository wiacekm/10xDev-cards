/**
 * MarkdownEditor – Unit tests
 *
 * Tests edit/preview toggle, character count, markdown rendering, and accessibility.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { MarkdownEditor } from "./MarkdownEditor";

describe("MarkdownEditor", () => {
  const defaultProps = {
    label: "Przód (pytanie)",
    value: "",
    onChange: vi.fn(),
    ariaLabel: "Przód fiszki - treść pytania",
    placeholder: "Wpisz treść pytania...",
  };

  describe("Rendering", () => {
    it("should render label and textarea in edit mode", () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} />);
      expect(screen.getByText("Przód (pytanie)")).toBeInTheDocument();
      expect(screen.getByRole("textbox", { name: /Przód fiszki/i })).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Wpisz treść pytania...")).toBeInTheDocument();
    });

    it("should show character count", () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} value="Hello" />);
      expect(screen.getByText("5/5000")).toBeInTheDocument();
    });

    it("should show error when provided", () => {
      renderWithProviders(
        <MarkdownEditor {...defaultProps} value="" error="Pole jest wymagane" />
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Pole jest wymagane");
    });

    it("should have aria-invalid when error is present", () => {
      renderWithProviders(
        <MarkdownEditor {...defaultProps} value="" error="Error" />
      );
      expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    });
  });

  describe("Edit mode", () => {
    it("should display value in textarea", () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} value="Test content" />);
      expect(screen.getByRole("textbox")).toHaveValue("Test content");
    });

    it("should call onChange when typing", async () => {
      const onChange = vi.fn();
      renderWithProviders(<MarkdownEditor {...defaultProps} onChange={onChange} />);
      await userEvent.type(screen.getByRole("textbox"), "x");
      expect(onChange).toHaveBeenCalled();
    });
  });

  describe("Preview mode", () => {
    it("should show Podgląd button", () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Przełącz na podgląd/i })).toBeInTheDocument();
    });

    it("should toggle to preview mode when Podgląd clicked", async () => {
      renderWithProviders(
        <MarkdownEditor {...defaultProps} value="**bold** and *italic*" />
      );
      await userEvent.click(screen.getByRole("button", { name: /Przełącz na podgląd/i }));
      expect(screen.getByRole("button", { name: /Przełącz na edycję/i })).toBeInTheDocument();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("should render markdown in preview mode", async () => {
      renderWithProviders(
        <MarkdownEditor {...defaultProps} value="**bold**" />
      );
      await userEvent.click(screen.getByRole("button", { name: /Przełącz na podgląd/i }));
      const preview = document.querySelector('[aria-label="Podgląd: Przód fiszki - treść pytania"]');
      expect(preview).toBeInTheDocument();
      expect(preview?.innerHTML).toContain("<strong>bold</strong>");
    });

    it("should show placeholder when preview is empty", async () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} value="" />);
      await userEvent.click(screen.getByRole("button", { name: /Przełącz na podgląd/i }));
      expect(screen.getByText("Brak treści do wyświetlenia")).toBeInTheDocument();
    });

    it("should toggle back to edit mode when Edytuj clicked", async () => {
      renderWithProviders(<MarkdownEditor {...defaultProps} value="test" />);
      await userEvent.click(screen.getByRole("button", { name: /Przełącz na podgląd/i }));
      await userEvent.click(screen.getByRole("button", { name: /Przełącz na edycję/i }));
      expect(screen.getByRole("textbox")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Przełącz na podgląd/i })).toBeInTheDocument();
    });
  });

  describe("Character limit", () => {
    it("should show over-limit styling when exceeding maxLength", () => {
      renderWithProviders(
        <MarkdownEditor
          {...defaultProps}
          value={"x".repeat(5001)}
          maxLength={5000}
        />
      );
      const countSpan = screen.getByText("5001/5000");
      expect(countSpan).toHaveClass("text-destructive");
    });
  });
});
