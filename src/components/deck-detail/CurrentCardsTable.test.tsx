/**
 * CurrentCardsTable – Unit tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { CurrentCardsTable } from "./CurrentCardsTable";
import type { FlashcardListItemDTO } from "../../types";

const fixedNow = new Date("2025-06-15T12:00:00.000Z");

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

  describe("due date formatting", () => {
    beforeEach(() => {
      vi.useFakeTimers({ now: fixedNow });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows em dash when due is null", () => {
      const cards = [createCard("id-1", "Card", { due: null })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
    });

    it("shows 'Dzisiaj' when due is today", () => {
      const cards = [createCard("id-1", "Card", { due: "2025-06-15T23:59:59.999Z" })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getByText("Dzisiaj")).toBeInTheDocument();
    });

    it("shows 'Jutro' when due is tomorrow", () => {
      const cards = [createCard("id-1", "Card", { due: "2025-06-16T12:00:00.000Z" })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getByText("Jutro")).toBeInTheDocument();
    });

    it("shows 'X dni temu' when due is in the past", () => {
      const cards = [createCard("id-1", "Card", { due: "2025-06-12T12:00:00.000Z" })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getByText("3 dni temu")).toBeInTheDocument();
    });

    it("shows 'Za X dni' when due is within 7 days", () => {
      const cards = [createCard("id-1", "Card", { due: "2025-06-20T12:00:00.000Z" })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getByText("Za 5 dni")).toBeInTheDocument();
    });
  });

  describe("keyboard", () => {
    it("calls onRowClick when Enter is pressed on row", async () => {
      const onRowClick = vi.fn();
      const user = userEvent.setup();
      renderWithProviders(<CurrentCardsTable {...defaultProps} onRowClick={onRowClick} />);
      const row = screen.getByRole("button", { name: /otwórz fiszkę: first card/i });
      row.focus();
      await user.keyboard("{Enter}");
      expect(onRowClick).toHaveBeenCalledWith("id-1");
    });

    it("calls onRemoveClick when Delete is pressed on row", async () => {
      const onRemoveClick = vi.fn();
      const user = userEvent.setup();
      renderWithProviders(<CurrentCardsTable {...defaultProps} onRemoveClick={onRemoveClick} />);
      const row = screen.getByRole("button", { name: /otwórz fiszkę: first card/i });
      row.focus();
      await user.keyboard("{Delete}");
      expect(onRemoveClick).toHaveBeenCalledWith("id-1");
    });
  });

  describe("tags", () => {
    it("shows em dash when card has no tags", () => {
      const cards = [createCard("id-1", "Card", { tags: [] })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      const cells = screen.getAllByRole("cell");
      const mutedCell = cells.find((c) => c.textContent === "—");
      expect(mutedCell).toBeInTheDocument();
    });

    it("shows '+N' badge when card has more than 3 tags", () => {
      const tags = [
        { id: "t1", name: "A" },
        { id: "t2", name: "B" },
        { id: "t3", name: "C" },
        { id: "t4", name: "D" },
      ];
      const cards = [createCard("id-1", "Card", { tags })];
      renderWithProviders(<CurrentCardsTable {...defaultProps} cards={cards} />);
      expect(screen.getByText("+1")).toBeInTheDocument();
    });
  });
});
