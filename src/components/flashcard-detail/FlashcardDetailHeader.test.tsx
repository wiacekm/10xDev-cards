/**
 * FlashcardDetailHeader – Unit tests
 *
 * Tests header rendering and dropdown actions.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FlashcardDetailHeader } from "./FlashcardDetailHeader";

describe("FlashcardDetailHeader", () => {
  const defaultProps = {
    hasBackup: false,
    onRollbackClick: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render title", () => {
      renderWithProviders(<FlashcardDetailHeader {...defaultProps} />);
      expect(screen.getByRole("heading", { name: "Edytuj fiszkę" })).toBeInTheDocument();
    });

    it("should render more options button", () => {
      renderWithProviders(<FlashcardDetailHeader {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Więcej opcji/i })).toBeInTheDocument();
    });
  });

  describe("Dropdown menu", () => {
    it("should open dropdown when more options clicked", async () => {
      renderWithProviders(<FlashcardDetailHeader {...defaultProps} />);
      await userEvent.click(screen.getByRole("button", { name: /Więcej opcji/i }));
      expect(screen.getByText("Zobacz historię")).toBeInTheDocument();
      expect(screen.getByText("Przywróć poprzednią wersję")).toBeInTheDocument();
    });

    it("should call onRollbackClick when rollback menu item is clicked", async () => {
      const onRollbackClick = vi.fn();
      renderWithProviders(
        <FlashcardDetailHeader hasBackup onRollbackClick={onRollbackClick} />
      );
      await userEvent.click(screen.getByRole("button", { name: /Więcej opcji/i }));
      await userEvent.click(screen.getByText("Przywróć poprzednią wersję"));
      expect(onRollbackClick).toHaveBeenCalledTimes(1);
    });

    it("should disable rollback items when hasBackup is false", async () => {
      renderWithProviders(<FlashcardDetailHeader {...defaultProps} />);
      await userEvent.click(screen.getByRole("button", { name: /Więcej opcji/i }));
      const rollbackItem = screen.getByText("Przywróć poprzednią wersję").closest("[role='menuitem']");
      expect(rollbackItem).toHaveAttribute("aria-disabled", "true");
      expect(rollbackItem).toHaveAttribute("data-disabled");
    });

    it("should enable rollback items when hasBackup is true", async () => {
      renderWithProviders(<FlashcardDetailHeader hasBackup onRollbackClick={vi.fn()} />);
      await userEvent.click(screen.getByRole("button", { name: /Więcej opcji/i }));
      const rollbackItem = screen.getByText("Przywróć poprzednią wersję").closest("[role='menuitem']");
      expect(rollbackItem).not.toBeDisabled();
    });
  });
});
