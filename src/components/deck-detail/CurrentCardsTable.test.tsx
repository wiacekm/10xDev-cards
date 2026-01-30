/**
 * CurrentCardsTable – Unit tests
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { CurrentCardsTable } from "./CurrentCardsTable";
import type { FlashcardListItemDTO } from "../../types";

const createCard = (
  id: string,
  front: string,
  opts: { due?: string | null; tags?: { id: string; name: string }[] } = {}
): FlashcardListItemDTO => ({
  id,
  front,
  back: `back-${id}`,
  tags: opts.tags ?? [],
  state: "new",
  due: opts.due ?? null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
});

describe("CurrentCardsTable", () => {
  const defaultProps = {
    cards: [
      createCard("id-1", "First card"),
      createCard("id-2", "Second card", { tags: [{ id: "t1", name: "Tag1" }] }),
    ],
    onRowClick: vi.fn(),
    onRemoveClick: vi.fn(),
    removingCardId: null as string | null,
  };

  it("should render table headers", () => {
    renderWithProviders(<CurrentCardsTable {...defaultProps} />);
    expect(screen.getByRole("columnheader", { name: /treść/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /tagi/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /akcje/i })).toBeInTheDocument();
  });

  it("should render a row per card", () => {
    renderWithProviders(<CurrentCardsTable {...defaultProps} />);
    expect(screen.getByText("First card")).toBeInTheDocument();
    expect(screen.getByText("Second card")).toBeInTheDocument();
  });

  it("should call onRowClick with card id when row is clicked", async () => {
    const onRowClick = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<CurrentCardsTable {...defaultProps} onRowClick={onRowClick} />);
    await user.click(screen.getByRole("button", { name: /otwórz fiszkę: first card/i }));
    expect(onRowClick).toHaveBeenCalledWith("id-1");
  });

  it("should call onRemoveClick when remove button is clicked", async () => {
    const onRemoveClick = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<CurrentCardsTable {...defaultProps} onRemoveClick={onRemoveClick} />);
    await user.click(screen.getByRole("button", { name: /usuń fiszkę z talii: first card/i }));
    expect(onRemoveClick).toHaveBeenCalledWith("id-1");
  });

  it("should disable remove button when row is removing", () => {
    renderWithProviders(<CurrentCardsTable {...defaultProps} removingCardId="id-1" />);
    const btn = screen.getByRole("button", { name: /usuń fiszkę z talii: first card/i });
    expect(btn).toBeDisabled();
  });
});
