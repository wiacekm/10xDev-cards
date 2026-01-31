/**
 * DeleteConfirmDialog – Unit tests
 *
 * Tests title/description for count 1 vs many, Anuluj/Usuń, onConfirm, isLoading.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

describe("DeleteConfirmDialog", () => {
  describe("Rendering", () => {
    it("should render title and description for single delete (count 1)", () => {
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          count={1}
          isLoading={false}
        />
      );
      expect(screen.getByRole("alertdialog", { name: "Usuń fiszkę" })).toBeInTheDocument();
      expect(
        screen.getByText("Czy na pewno chcesz usunąć tę fiszkę? Ta operacja jest nieodwracalna.")
      ).toBeInTheDocument();
    });

    it("should render title and description for bulk delete (count > 1)", () => {
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          count={5}
          isLoading={false}
        />
      );
      expect(screen.getByRole("alertdialog", { name: "Usuń 5 fiszek" })).toBeInTheDocument();
      expect(
        screen.getByText("Czy na pewno chcesz usunąć 5 fiszek? Ta operacja jest nieodwracalna.")
      ).toBeInTheDocument();
    });

    it("should show Anuluj and Usuń buttons when not loading", () => {
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          count={1}
          isLoading={false}
        />
      );
      expect(screen.getByRole("button", { name: "Anuluj" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Usuń" })).toBeInTheDocument();
    });

    it("should show Usuwanie... and disable buttons when isLoading", () => {
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          count={1}
          isLoading={true}
        />
      );
      expect(screen.getByRole("button", { name: "Anuluj" })).toBeDisabled();
      expect(screen.getByText("Usuwanie...")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onConfirm when Usuń is clicked", async () => {
      const onConfirm = vi.fn();
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={onConfirm}
          count={1}
          isLoading={false}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Usuń" }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("should call onOpenChange(false) when Anuluj is clicked", async () => {
      const onOpenChange = vi.fn();
      renderWithProviders(
        <DeleteConfirmDialog
          open={true}
          onOpenChange={onOpenChange}
          onConfirm={vi.fn()}
          count={1}
          isLoading={false}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Anuluj" }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
