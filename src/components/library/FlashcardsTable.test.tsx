/**
 * FlashcardsTable – Unit tests
 *
 * Tests table region, select-all checkbox, empty state, row callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FlashcardsTable } from "./FlashcardsTable";
import type { FlashcardListItemDTO } from "@/types";

const mockFlashcards: FlashcardListItemDTO[] = [
  {
    id: "fc-1",
    front: "Front one",
    back: "Back one",
    tags: [{ id: "t1", name: "JS" }],
    state: "new",
    due: null,
    created_at: "2025-01-01",
    updated_at: "2025-01-01",
  },
  {
    id: "fc-2",
    front: "Front two",
    back: "Back two",
    tags: [],
    state: "learning",
    due: "2025-02-01",
    created_at: "2025-01-01",
    updated_at: "2025-01-01",
  },
];

describe("FlashcardsTable", () => {
  it("should render region with aria-label", () => {
    renderWithProviders(
      <FlashcardsTable
        flashcards={mockFlashcards}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    expect(screen.getByRole("region", { name: "Tabela fiszek" })).toBeInTheDocument();
  });

  it("should render select-all checkbox in header", () => {
    renderWithProviders(
      <FlashcardsTable
        flashcards={mockFlashcards}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    expect(
      screen.getByRole("checkbox", { name: "Zaznacz wszystkie fiszki na tej stronie" })
    ).toBeInTheDocument();
  });

  it("should show empty state when no flashcards", () => {
    renderWithProviders(
      <FlashcardsTable
        flashcards={[]}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    expect(screen.getByText("Brak fiszek do wyświetlenia")).toBeInTheDocument();
  });

  it("should render a row per flashcard with testid", () => {
    renderWithProviders(
      <FlashcardsTable
        flashcards={mockFlashcards}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    expect(screen.getByTestId("flashcard-row-fc-1")).toBeInTheDocument();
    expect(screen.getByTestId("flashcard-row-fc-2")).toBeInTheDocument();
  });

  it("should call onSelectAll when select-all checkbox is clicked", async () => {
    const onSelectAll = vi.fn();
    renderWithProviders(
      <FlashcardsTable
        flashcards={mockFlashcards}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={onSelectAll}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Zaznacz wszystkie fiszki na tej stronie" })
    );
    expect(onSelectAll).toHaveBeenCalled();
  });

  it("should call onRowClick when row is clicked", async () => {
    const onRowClick = vi.fn();
    renderWithProviders(
      <FlashcardsTable
        flashcards={mockFlashcards}
        selectedIds={new Set()}
        onSelectionChange={vi.fn()}
        onSelectAll={vi.fn()}
        onRowClick={onRowClick}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        isAllSelected={false}
      />
    );
    await userEvent.click(screen.getByText("Front one"));
    expect(onRowClick).toHaveBeenCalledWith("fc-1");
  });
});
