/**
 * DeleteConfirmDialog – Unit tests
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

describe("DeleteConfirmDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    deckName: "My Deck",
    onConfirm: vi.fn(),
    isLoading: false,
  };

  it("should render title", () => {
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} />);
    expect(screen.getByRole("alertdialog", { name: /Czy na pewno chcesz usunąć talię/i })).toBeInTheDocument();
  });

  it("should render deck name in description", () => {
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} deckName="Test Deck Name" />);
    expect(screen.getByText(/Test Deck Name/)).toBeInTheDocument();
  });

  it("should render Cancel and Confirm buttons when not loading", () => {
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} />);
    expect(screen.getByRole("button", { name: /Anuluj/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Usuń talię/i })).toBeInTheDocument();
  });

  it("should show loading state when isLoading is true", () => {
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} isLoading={true} />);
    expect(screen.getByRole("button", { name: /Usuwanie/i })).toBeDisabled();
  });

  it("should call onConfirm when Usuń talię is clicked", async () => {
    const onConfirm = vi.fn();
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole("button", { name: /Usuń talię/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("should call onOpenChange when Cancel is clicked", async () => {
    const onOpenChange = vi.fn();
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole("button", { name: /Anuluj/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("should not render content when open is false", () => {
    renderWithProviders(<DeleteConfirmDialog {...defaultProps} open={false} />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
