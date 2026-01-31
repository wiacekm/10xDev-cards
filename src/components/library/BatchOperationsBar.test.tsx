/**
 * BatchOperationsBar – Unit tests
 *
 * Tests selected count text (1 / 2-4 / 5+), toolbar role, and button callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { BatchOperationsBar } from "./BatchOperationsBar";

describe("BatchOperationsBar", () => {
  describe("Rendering", () => {
    it("should render toolbar with aria-label", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByRole("toolbar", { name: "Operacje na zaznaczonych fiszkach" })).toBeInTheDocument();
    });

    it("should display singular text for 1 selected", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByText("1 fiszka zaznaczona")).toBeInTheDocument();
    });

    it("should display plural (2-4) text for 3 selected", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={3}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByText("3 fiszki zaznaczone")).toBeInTheDocument();
    });

    it("should display plural (5+) text for 10 selected", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={10}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByText("10 fiszek zaznaczonych")).toBeInTheDocument();
    });

    it("should render Add to deck, Delete, and Deselect buttons", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={2}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByRole("button", { name: "Dodaj 2 fiszek do talii" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Usuń 2 zaznaczonych fiszek" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Odznacz wszystkie fiszki" })).toBeInTheDocument();
    });

    it("should disable action buttons when isDeleting is true", () => {
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={true}
          isAddingToDeck={false}
        />
      );
      expect(screen.getByRole("button", { name: "Dodaj 1 fiszek do talii" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Usuń 1 zaznaczonych fiszek" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Odznacz wszystkie fiszki" })).toBeDisabled();
    });
  });

  describe("User interactions", () => {
    it("should call onBulkDelete when delete button is clicked", async () => {
      const onBulkDelete = vi.fn();
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={onBulkDelete}
          onAddToDeck={vi.fn()}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Usuń 1 zaznaczonych fiszek" }));
      expect(onBulkDelete).toHaveBeenCalledTimes(1);
    });

    it("should call onAddToDeck when add to deck button is clicked", async () => {
      const onAddToDeck = vi.fn();
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={vi.fn()}
          onAddToDeck={onAddToDeck}
          onDeselectAll={vi.fn()}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Dodaj 1 fiszek do talii" }));
      expect(onAddToDeck).toHaveBeenCalledTimes(1);
    });

    it("should call onDeselectAll when deselect button is clicked", async () => {
      const onDeselectAll = vi.fn();
      renderWithProviders(
        <BatchOperationsBar
          selectedCount={1}
          onBulkDelete={vi.fn()}
          onAddToDeck={vi.fn()}
          onDeselectAll={onDeselectAll}
          isDeleting={false}
          isAddingToDeck={false}
        />
      );
      await userEvent.click(screen.getByRole("button", { name: "Odznacz wszystkie fiszki" }));
      expect(onDeselectAll).toHaveBeenCalledTimes(1);
    });
  });
});
