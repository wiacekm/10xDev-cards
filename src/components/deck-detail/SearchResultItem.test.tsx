/**
 * SearchResultItem – Unit tests
 *
 * Tests rendering (front text, tags, truncation), selection state, and user interactions.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { SearchResultItem } from "./SearchResultItem";
import type { FlashcardListItemDTO } from "../../types";

const createFlashcard = (
  id: string,
  front: string,
  tags: { id: string; name: string }[] = []
): FlashcardListItemDTO => ({
  id,
  front,
  back: `back-${id}`,
  tags,
  state: "new",
  due: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
});

describe("SearchResultItem", () => {
  describe("Rendering – structure", () => {
    it("should render flashcard front text", () => {
      const flashcard = createFlashcard("id-1", "Hello world");
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      expect(screen.getByText("Hello world")).toBeInTheDocument();
    });

    it("should truncate front text longer than 80 characters", () => {
      const longFront = "a".repeat(90);
      const flashcard = createFlashcard("id-1", longFront);
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      const truncated = longFront.slice(0, 80).trim() + "...";
      expect(screen.getByText(truncated)).toBeInTheDocument();
    });

    it("should have role button and aria-pressed for selection state", () => {
      const flashcard = createFlashcard("id-1", "Card");
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={true} onToggleSelect={vi.fn()} />
      );

      const row = screen.getByRole("button", { name: /zaznacz fiszkę: card/i });
      expect(row).toBeInTheDocument();
      expect(row).toHaveAttribute("aria-pressed", "true");
    });

    it("should show aria-pressed false when not selected", () => {
      const flashcard = createFlashcard("id-1", "Card");
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      expect(screen.getByRole("button", { name: /zaznacz fiszkę: card/i })).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    });
  });

  describe("Rendering – tags", () => {
    it("should render up to 3 tags", () => {
      const tags = [
        { id: "t1", name: "Tag1" },
        { id: "t2", name: "Tag2" },
        { id: "t3", name: "Tag3" },
      ];
      const flashcard = createFlashcard("id-1", "Card", tags);
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      expect(screen.getByText("Tag1")).toBeInTheDocument();
      expect(screen.getByText("Tag2")).toBeInTheDocument();
      expect(screen.getByText("Tag3")).toBeInTheDocument();
    });

    it("should show +N badge when more than 3 tags", () => {
      const tags = [
        { id: "t1", name: "Tag1" },
        { id: "t2", name: "Tag2" },
        { id: "t3", name: "Tag3" },
        { id: "t4", name: "Tag4" },
      ];
      const flashcard = createFlashcard("id-1", "Card", tags);
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      expect(screen.getByText("+1")).toBeInTheDocument();
    });

    it("should not show tags section when no tags", () => {
      const flashcard = createFlashcard("id-1", "Card", []);
      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={vi.fn()} />
      );

      expect(screen.queryByText("Tag1")).not.toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onToggleSelect when row is clicked", async () => {
      const onToggleSelect = vi.fn();
      const flashcard = createFlashcard("id-1", "Card");
      const user = userEvent.setup();

      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={onToggleSelect} />
      );

      await user.click(screen.getByRole("button", { name: /zaznacz fiszkę: card/i }));

      expect(onToggleSelect).toHaveBeenCalledTimes(1);
    });

    it("should call onToggleSelect when Enter is pressed", async () => {
      const onToggleSelect = vi.fn();
      const flashcard = createFlashcard("id-1", "Card");
      const user = userEvent.setup();

      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={onToggleSelect} />
      );

      const row = screen.getByRole("button", { name: /zaznacz fiszkę: card/i });
      row.focus();
      await user.keyboard("{Enter}");

      expect(onToggleSelect).toHaveBeenCalledTimes(1);
    });

    it("should call onToggleSelect when Space is pressed", async () => {
      const onToggleSelect = vi.fn();
      const flashcard = createFlashcard("id-1", "Card");
      const user = userEvent.setup();

      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={onToggleSelect} />
      );

      const row = screen.getByRole("button", { name: /zaznacz fiszkę: card/i });
      row.focus();
      await user.keyboard(" ");

      expect(onToggleSelect).toHaveBeenCalledTimes(1);
    });

    it("should call onToggleSelect when checkbox is clicked", async () => {
      const onToggleSelect = vi.fn();
      const flashcard = createFlashcard("id-1", "Card");
      const user = userEvent.setup();

      renderWithProviders(
        <SearchResultItem flashcard={flashcard} isSelected={false} onToggleSelect={onToggleSelect} />
      );

      const checkbox = screen.getByRole("checkbox", { name: /zaznacz fiszkę: card/i });
      await user.click(checkbox);

      expect(onToggleSelect).toHaveBeenCalled();
    });
  });
});
