/**
 * RemoveCardConfirmDialog – Unit tests
 *
 * Tests rendering (open state, title, description, card front, buttons) and callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { RemoveCardConfirmDialog } from "./RemoveCardConfirmDialog";

describe("RemoveCardConfirmDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirm: vi.fn(),
    isLoading: false,
    cardFront: "Front text of the card",
  };

  describe("Rendering – when open", () => {
    it("should render dialog title", () => {
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} />);

      expect(screen.getByRole("alertdialog", { name: /usuń fiszkę z talii/i })).toBeInTheDocument();
      expect(screen.getByText("Usuń fiszkę z talii?")).toBeInTheDocument();
    });

    it("should render description about card staying in library", () => {
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} />);

      expect(screen.getByText(/fiszka zostanie usunięta z tej talii/i)).toBeInTheDocument();
      expect(screen.getByText(/pozostanie w Twojej bibliotece/i)).toBeInTheDocument();
    });

    it("should render card front when provided", () => {
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} cardFront="My card front" />);

      expect(screen.getByText("My card front")).toBeInTheDocument();
    });

    it("should render Anuluj and Usuń z talii buttons", () => {
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} />);

      expect(screen.getByRole("button", { name: /anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /usuń z talii/i })).toBeInTheDocument();
    });

    it("should truncate long card front to 100 chars", () => {
      const longFront = "a".repeat(110);
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} cardFront={longFront} />);

      const truncated = longFront.slice(0, 100).trim() + "...";
      expect(screen.getByText(truncated)).toBeInTheDocument();
    });
  });

  describe("Rendering – loading state", () => {
    it("should show Usuwanie... and disable buttons when isLoading", () => {
      renderWithProviders(<RemoveCardConfirmDialog {...defaultProps} isLoading={true} />);

      expect(screen.getByText(/usuwanie/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /anuluj/i })).toBeDisabled();
      const confirmButton = screen.getByRole("button", { name: /usuwanie/i });
      expect(confirmButton).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirm when Usuń z talii is clicked", async () => {
      const onConfirm = vi.fn();
      const user = userEvent.setup();

      renderWithProviders(
        <RemoveCardConfirmDialog {...defaultProps} onConfirm={onConfirm} />
      );

      await user.click(screen.getByRole("button", { name: /usuń z talii/i }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
