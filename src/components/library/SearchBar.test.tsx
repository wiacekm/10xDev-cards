/**
 * SearchBar – Unit tests
 *
 * Tests input rendering, placeholder, clear button, loading state,
 * onChange (including Enter key), and max length.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { SearchBar } from "./SearchBar";

describe("SearchBar", () => {
  describe("Rendering", () => {
    it("should render search input with default placeholder", () => {
      renderWithProviders(<SearchBar value="" onChange={vi.fn()} isLoading={false} />);
      const input = screen.getByRole("searchbox", { name: "Wyszukaj fiszki" });
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute("placeholder", "Szukaj fiszek...");
    });

    it("should render with custom placeholder", () => {
      renderWithProviders(
        <SearchBar value="" onChange={vi.fn()} isLoading={false} placeholder="Custom placeholder" />
      );
      expect(screen.getByPlaceholderText("Custom placeholder")).toBeInTheDocument();
    });

    it("should display value when provided", () => {
      renderWithProviders(<SearchBar value="test query" onChange={vi.fn()} isLoading={false} />);
      expect(screen.getByRole("searchbox")).toHaveValue("test query");
    });

    it("should show clear button when input has text", () => {
      renderWithProviders(<SearchBar value="foo" onChange={vi.fn()} isLoading={false} />);
      expect(screen.getByRole("button", { name: "Wyczyść wyszukiwanie" })).toBeInTheDocument();
    });

    it("should not show clear button when input is empty", () => {
      renderWithProviders(<SearchBar value="" onChange={vi.fn()} isLoading={false} />);
      expect(screen.queryByRole("button", { name: "Wyczyść wyszukiwanie" })).not.toBeInTheDocument();
    });

    it("should show loading indicator when isLoading is true", () => {
      renderWithProviders(<SearchBar value="" onChange={vi.fn()} isLoading={true} />);
      expect(screen.getByLabelText("Wyszukiwanie...")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange when user types", async () => {
      const onChange = vi.fn();
      renderWithProviders(<SearchBar value="" onChange={onChange} isLoading={false} />);
      const input = screen.getByRole("searchbox");
      await userEvent.type(input, "a");
      // Debounced: after typing, we need to wait for debounce or trigger Enter
      await userEvent.type(input, "{Enter}");
      expect(onChange).toHaveBeenCalled();
    });

    it("should call onChange with empty string when clear button is clicked", async () => {
      const onChange = vi.fn();
      renderWithProviders(<SearchBar value="test" onChange={onChange} isLoading={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Wyczyść wyszukiwanie" }));
      expect(onChange).toHaveBeenCalledWith("");
    });

    it("should limit input to max length (500)", async () => {
      const longString = "a".repeat(600);
      renderWithProviders(<SearchBar value="" onChange={vi.fn()} isLoading={false} />);
      const input = screen.getByRole("searchbox");
      await userEvent.type(input, longString);
      expect(input).toHaveAttribute("maxLength", "500");
      expect((input as HTMLInputElement).value.length).toBeLessThanOrEqual(500);
    });
  });
});
