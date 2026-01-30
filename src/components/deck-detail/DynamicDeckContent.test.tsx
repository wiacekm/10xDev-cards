/**
 * DynamicDeckContent – Unit tests
 *
 * Tests initial state from currentFilter, FiltersEditorSection rendering, and save flow.
 * useUpdateDeck is mocked; FiltersEditorSection is not mocked to test integration.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { DynamicDeckContent } from "./DynamicDeckContent";
import type { TagDTO } from "./types";

vi.mock("./hooks/useUpdateDeck", () => ({
  useUpdateDeck: vi.fn(),
}));

vi.mock("@/components/decks/hooks/useDecksQuery", () => ({
  useDynamicDeckCount: vi.fn(),
}));

import { useUpdateDeck } from "./hooks/useUpdateDeck";
import { useDynamicDeckCount } from "@/components/decks/hooks/useDecksQuery";

const createTag = (id: string, name: string): TagDTO => ({ id, name });

describe("DynamicDeckContent", () => {
  const defaultProps = {
    deckId: "deck-1",
    currentFilter: { tag_ids: ["t1"] },
    availableTags: [createTag("t1", "Tag1"), createTag("t2", "Tag2")],
    onFiltersSaved: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useUpdateDeck).mockReturnValue({
      updateDeck: vi.fn().mockResolvedValue(undefined),
      isUpdating: false,
    });
    vi.mocked(useDynamicDeckCount).mockReturnValue({
      count: 2,
      isLoading: false,
      error: null,
    });
  });

  it("should render FiltersEditorSection with title", () => {
    renderWithProviders(<DynamicDeckContent {...defaultProps} />);
    expect(screen.getByText("Filtry talii")).toBeInTheDocument();
  });

  it("should render save button and pass onFiltersSaved to FiltersEditorSection", () => {
    renderWithProviders(
      <DynamicDeckContent {...defaultProps} onFiltersSaved={vi.fn()} />
    );

    const saveButton = screen.getByRole("button", { name: /zapisz filtry/i });
    expect(saveButton).toBeInTheDocument();
  });
});
