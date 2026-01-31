/**
 * BatchActionBar – Unit tests
 *
 * Tests rendering, selection state, callbacks, and disabled states.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { BatchActionBar } from "./BatchActionBar";

describe("BatchActionBar", () => {
  const defaultProps = {
    totalCount: 10,
    selectedCount: 5,
    allSelected: false,
    onSelectAllChange: vi.fn(),
    onSave: vi.fn(),
    onCancel: vi.fn(),
    isSaving: false,
  };

  describe("Rendering", () => {
    it("should render select all checkbox with label", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} />);
      expect(screen.getByRole("checkbox", { name: /Select all cards/i })).toBeInTheDocument();
      expect(screen.getByText("Select all")).toBeInTheDocument();
    });

    it("should display selected count badge", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} />);
      expect(screen.getByText("5 of 10 selected")).toBeInTheDocument();
    });

    it("should render Cancel and Save buttons", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Save Selected \(5\)/i })).toBeInTheDocument();
    });

    it("should show checked state when allSelected is true", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} allSelected={true} />);
      expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("should show unchecked state when allSelected is false", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} />);
      expect(screen.getByRole("checkbox")).not.toBeChecked();
    });

    it("should show Saving... when isSaving is true", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} isSaving={true} />);
      expect(screen.getByRole("button", { name: /Saving/i })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onSelectAllChange when checkbox is clicked", async () => {
      const onSelectAllChange = vi.fn();
      renderWithProviders(
        <BatchActionBar {...defaultProps} onSelectAllChange={onSelectAllChange} />
      );
      await userEvent.click(screen.getByRole("checkbox"));
      expect(onSelectAllChange).toHaveBeenCalled();
    });

    it("should call onCancel when Cancel button is clicked", async () => {
      const onCancel = vi.fn();
      renderWithProviders(<BatchActionBar {...defaultProps} onCancel={onCancel} />);
      await userEvent.click(screen.getByRole("button", { name: /Cancel/i }));
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("should call onSave when Save Selected button is clicked", async () => {
      const onSave = vi.fn();
      renderWithProviders(<BatchActionBar {...defaultProps} onSave={onSave} />);
      await userEvent.click(screen.getByRole("button", { name: /Save Selected \(5\)/i }));
      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  describe("Disabled states", () => {
    it("should disable Save button when selectedCount is 0", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} selectedCount={0} />);
      expect(screen.getByRole("button", { name: /Save Selected \(0\)/i })).toBeDisabled();
    });

    it("should disable buttons and checkbox when isSaving", () => {
      renderWithProviders(<BatchActionBar {...defaultProps} isSaving={true} />);
      expect(screen.getByRole("checkbox")).toBeDisabled();
      expect(screen.getByRole("button", { name: /Cancel/i })).toBeDisabled();
    });
  });
});
