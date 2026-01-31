/**
 * RollbackConfirmDialog – Unit tests
 *
 * Tests dialog content, callbacks, and loading state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { RollbackConfirmDialog } from "./RollbackConfirmDialog";

describe("RollbackConfirmDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirm: vi.fn(),
    isLoading: false,
  };

  describe("Rendering", () => {
    it("should render dialog content when open", () => {
      renderWithProviders(<RollbackConfirmDialog {...defaultProps} />);
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      expect(screen.getByText("Przywróć poprzednią wersję")).toBeInTheDocument();
      expect(
        screen.getByText(/Czy na pewno chcesz przywrócić poprzednią wersję/)
      ).toBeInTheDocument();
    });

    it("should render Cancel and Przywróć buttons", () => {
      renderWithProviders(<RollbackConfirmDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Przywróć$/i })).toBeInTheDocument();
    });

    it("should show loading state when isLoading", () => {
      renderWithProviders(<RollbackConfirmDialog {...defaultProps} isLoading />);
      expect(screen.getByText("Przywracanie...")).toBeInTheDocument();
      expect(screen.queryByText(/^Przywróć$/)).not.toBeInTheDocument();
    });

    it("should disable Cancel when loading", () => {
      renderWithProviders(<RollbackConfirmDialog {...defaultProps} isLoading />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirm when Przywróć is clicked", async () => {
      const onConfirm = vi.fn();
      renderWithProviders(<RollbackConfirmDialog {...defaultProps} onConfirm={onConfirm} />);
      await userEvent.click(screen.getByRole("button", { name: /^Przywróć$/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
