/**
 * UnsavedChangesDialog – Unit tests
 *
 * Tests dialog content and callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";

describe("UnsavedChangesDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirmLeave: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render dialog content when open", () => {
      renderWithProviders(<UnsavedChangesDialog {...defaultProps} />);
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      expect(screen.getByText("Niezapisane zmiany")).toBeInTheDocument();
      expect(
        screen.getByText(/Masz niezapisane zmiany w formularzu/)
      ).toBeInTheDocument();
    });

    it("should render Zostań and Opuść stronę buttons", () => {
      renderWithProviders(<UnsavedChangesDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Zostań/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Opuść stronę/i })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirmLeave when Opuść stronę is clicked", async () => {
      const onConfirmLeave = vi.fn();
      renderWithProviders(
        <UnsavedChangesDialog {...defaultProps} onConfirmLeave={onConfirmLeave} />
      );
      await userEvent.click(screen.getByRole("button", { name: /Opuść stronę/i }));
      expect(onConfirmLeave).toHaveBeenCalledTimes(1);
    });
  });
});
