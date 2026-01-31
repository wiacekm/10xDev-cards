/**
 * EditDeckDialog (decks) – Unit tests
 *
 * Tests rendering when deck is set, validation, submit (updateDeck), cancel. useDeckMutations and toast are mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { EditDeckDialog } from "./EditDeckDialog";
import type { EditDeckDialogProps } from "./types";
import type { DeckListItemDTO, TagDTO } from "./types";

vi.mock("./hooks", () => ({
  useDeckMutations: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

import { useDeckMutations } from "./hooks";

const createDeck = (overrides: Partial<DeckListItemDTO> = {}): DeckListItemDTO => ({
  id: "deck-1",
  name: "My Deck",
  description: "My description",
  type: "manual",
  card_count: 0,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

const createTag = (id: string, name: string): TagDTO => ({ id, name });

describe("EditDeckDialog (decks)", () => {
  const defaultProps: EditDeckDialogProps = {
    open: true,
    onOpenChange: vi.fn(),
    deck: createDeck(),
    availableTags: [createTag("t1", "Tag1")],
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDeckMutations).mockReturnValue({
      createDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      updateDeck: {
        mutate: vi.fn(),
        mutateAsync: vi.fn().mockResolvedValue(undefined),
        isPending: false,
        error: null,
      },
      deleteDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
    });
  });

  describe("Rendering", () => {
    it("should render dialog title and form with deck name and description when open", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);
      expect(screen.getByRole("dialog", { name: /Edytuj talię/i })).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Nazwa talii")).toHaveValue("My Deck");
      expect(screen.getByPlaceholderText("Opcjonalny opis talii")).toHaveValue("My description");
    });

    it("should render type badge", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);
      expect(screen.getByText("Ręczna")).toBeInTheDocument();
    });

    it("should render Anuluj and Zapisz zmiany buttons", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Zapisz zmiany/i })).toBeInTheDocument();
    });

    it("should return null when deck is null", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} deck={null} />);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onOpenChange(false) when Anuluj is clicked", async () => {
      const onOpenChange = vi.fn();
      renderWithProviders(<EditDeckDialog {...defaultProps} onOpenChange={onOpenChange} />);
      await userEvent.click(screen.getByRole("button", { name: /Anuluj/i }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("should call updateDeck.mutateAsync with changed name when form is submitted", async () => {
      const mutateAsync = vi.fn().mockResolvedValue(undefined);
      vi.mocked(useDeckMutations).mockReturnValue({
        createDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
        updateDeck: { mutate: vi.fn(), mutateAsync, isPending: false, error: null },
        deleteDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      });
      const onSuccess = vi.fn();
      const onOpenChange = vi.fn();
      renderWithProviders(
        <EditDeckDialog {...defaultProps} onSuccess={onSuccess} onOpenChange={onOpenChange} />
      );
      const nameInput = screen.getByPlaceholderText("Nazwa talii");
      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, "Updated Deck");
      await userEvent.click(screen.getByRole("button", { name: /Zapisz zmiany/i }));
      expect(mutateAsync).toHaveBeenCalledWith({
        id: "deck-1",
        data: expect.objectContaining({ name: "Updated Deck" }),
      });
      await vi.waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onSuccess).toHaveBeenCalled();
      });
    });
  });
});
