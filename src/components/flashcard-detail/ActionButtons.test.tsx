/**
 * ActionButtons – Unit tests
 *
 * Tests Save/Delete button rendering, disabled states, callbacks, and Ctrl+S hint.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { ActionButtons } from "./ActionButtons";

describe("ActionButtons", () => {
  const defaultProps = {
    onSave: vi.fn(),
    onDelete: vi.fn(),
    isSaving: false,
    isDeleting: false,
    isDirty: false,
    hasValidationErrors: false,
  };

  describe("Rendering", () => {
    it("should render Save and Delete buttons", () => {
      renderWithProviders(<ActionButtons {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Usuń/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Zapisz/i })).toBeInTheDocument();
    });

    it("should show Ctrl+S hint when dirty and no validation errors", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty hasValidationErrors={false} />);
      expect(screen.getByText(/Ctrl\+S/)).toBeInTheDocument();
    });

    it("should not show Ctrl+S hint when not dirty", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty={false} />);
      expect(screen.queryByText(/Ctrl\+S/)).not.toBeInTheDocument();
    });

    it("should not show Ctrl+S hint when has validation errors", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty hasValidationErrors />);
      expect(screen.queryByText(/Ctrl\+S/)).not.toBeInTheDocument();
    });
  });

  describe("Disabled states", () => {
    it("should disable Save when not dirty", () => {
      renderWithProviders(<ActionButtons {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Zapisz/i })).toBeDisabled();
    });

    it("should disable Save when has validation errors", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty hasValidationErrors />);
      expect(screen.getByRole("button", { name: /Zapisz/i })).toBeDisabled();
    });

    it("should disable Save when isSaving", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty isSaving />);
      expect(screen.getByRole("button", { name: /Zapisz/i })).toBeDisabled();
    });

    it("should disable Save when isDeleting", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty isDeleting />);
      expect(screen.getByRole("button", { name: /Zapisz/i })).toBeDisabled();
    });

    it("should enable Save when dirty, no errors, and not saving/deleting", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDirty />);
      expect(screen.getByRole("button", { name: /Zapisz/i })).not.toBeDisabled();
    });

    it("should disable Delete when isSaving", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isSaving />);
      expect(screen.getByRole("button", { name: /Usuń/i })).toBeDisabled();
    });

    it("should disable Delete when isDeleting", () => {
      renderWithProviders(<ActionButtons {...defaultProps} isDeleting />);
      expect(screen.getByRole("button", { name: /Usuń/i })).toBeDisabled();
    });

    it("should enable Delete when not saving or deleting", () => {
      renderWithProviders(<ActionButtons {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Usuń/i })).not.toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onSave when Save is clicked", async () => {
      const onSave = vi.fn();
      renderWithProviders(<ActionButtons {...defaultProps} onSave={onSave} isDirty />);
      await userEvent.click(screen.getByRole("button", { name: /Zapisz/i }));
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    it("should call onDelete when Delete is clicked", async () => {
      const onDelete = vi.fn();
      renderWithProviders(<ActionButtons {...defaultProps} onDelete={onDelete} />);
      await userEvent.click(screen.getByRole("button", { name: /Usuń/i }));
      expect(onDelete).toHaveBeenCalledTimes(1);
    });
  });
});
