/**
 * DeleteConfirmDialog – Unit tests
 *
 * Tests dialog content, open state, callbacks, and loading state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

describe("DeleteConfirmDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirm: vi.fn(),
    isLoading: false,
  };

  describe("Rendering", () => {
    it("should render dialog content when open", () => {
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} />);
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      expect(screen.getByText("Usuń fiszkę")).toBeInTheDocument();
      expect(
        screen.getByText(/Czy na pewno chcesz usunąć tę fiszkę\?/)
      ).toBeInTheDocument();
    });

    it("should render Cancel and Delete buttons", () => {
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Usuń$/i })).toBeInTheDocument();
    });

    it("should show loading state when isLoading", () => {
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} isLoading />);
      expect(screen.getByText("Usuwanie...")).toBeInTheDocument();
      expect(screen.queryByText(/^Usuń$/)).not.toBeInTheDocument();
    });

    it("should disable Cancel when loading", () => {
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} isLoading />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirm when Delete is clicked", async () => {
      const onConfirm = vi.fn();
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} onConfirm={onConfirm} />);
      await userEvent.click(screen.getByRole("button", { name: /^Usuń$/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("should call onOpenChange when Cancel is clicked", async () => {
      const onOpenChange = vi.fn();
      renderWithProviders(<DeleteConfirmDialog {...defaultProps} onOpenChange={onOpenChange} />);
      await userEvent.click(screen.getByRole("button", { name: /Anuluj/i }));
      expect(onOpenChange).toHaveBeenCalled();
    });
  });
});
