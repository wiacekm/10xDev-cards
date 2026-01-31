/**
 * FlashcardTableRow – Unit tests
 *
 * Tests row display (front, tags, state), checkbox, actions menu, callbacks.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FlashcardTableRow } from "./FlashcardTableRow";
import type { FlashcardListItemDTO } from "@/types";

const mockFlashcard: FlashcardListItemDTO = {
  id: "fc-1",
  front: "What is React?",
  back: "A JavaScript library for building UIs",
  tags: [
    { id: "t1", name: "JavaScript" },
    { id: "t2", name: "React" },
  ],
  state: "learning",
  due: "2025-02-01T12:00:00.000Z",
  created_at: "2025-01-01",
  updated_at: "2025-01-01",
};

describe("FlashcardTableRow", () => {
  it("should render row with front text", () => {
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText("What is React?")).toBeInTheDocument();
  });

  it("should render state badge", () => {
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText("W nauce")).toBeInTheDocument();
  });

  it("should render tags as badges", () => {
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText("JavaScript")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
  });

  it("should call onSelectionChange when checkbox is toggled", async () => {
    const onSelectionChange = vi.fn();
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={onSelectionChange}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    const checkbox = screen.getByRole("checkbox", { name: /Zaznacz fiszkę:/i });
    await userEvent.click(checkbox);
    expect(onSelectionChange).toHaveBeenCalledWith(true);
  });

  it("should call onRowClick when row is clicked", async () => {
    const onRowClick = vi.fn();
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={onRowClick}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    await userEvent.click(screen.getByText("What is React?"));
    expect(onRowClick).toHaveBeenCalled();
  });

  it("should call onEdit when Edytuj is clicked in menu", async () => {
    const onEdit = vi.fn();
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={onEdit}
        onDelete={vi.fn()}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Otwórz menu akcji" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edytuj" }));
    expect(onEdit).toHaveBeenCalled();
  });

  it("should call onDelete when Usuń is clicked in menu", async () => {
    const onDelete = vi.fn();
    renderWithProviders(
      <FlashcardTableRow
        flashcard={mockFlashcard}
        isSelected={false}
        onSelectionChange={vi.fn()}
        onRowClick={vi.fn()}
        onEdit={vi.fn()}
        onDelete={onDelete}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Otwórz menu akcji" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Usuń" }));
    expect(onDelete).toHaveBeenCalled();
  });
});
