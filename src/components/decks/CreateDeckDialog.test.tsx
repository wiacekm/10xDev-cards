/**
 * CreateDeckDialog – Unit tests
 *
 * Tests rendering, validation, submit (createDeck), cancel. useDeckMutations and toast are mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { CreateDeckDialog } from "./CreateDeckDialog";
import type { CreateDeckDialogProps } from "./types";
import type { TagDTO } from "./types";

vi.mock("./hooks", () => ({
  useDeckMutations: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { useDeckMutations } from "./hooks";

const createTag = (id: string, name: string): TagDTO => ({ id, name });

describe("CreateDeckDialog", () => {
  const defaultProps: CreateDeckDialogProps = {
    open: true,
    onOpenChange: vi.fn(),
    availableTags: [createTag("t1", "Tag1")],
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDeckMutations).mockReturnValue({
      createDeck: {
        mutate: vi.fn(),
        mutateAsync: vi.fn().mockResolvedValue(undefined),
        isPending: false,
        error: null,
      },
      updateDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      deleteDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
    });
  });

  describe("Rendering", () => {
    it("should render dialog title and form when open", () => {
      renderWithProviders(<CreateDeckDialog {...defaultProps} />);
      expect(screen.getByRole("dialog", { name: /Utwórz nową talię/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/Nazwa/)).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Nazwa talii")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Opcjonalny opis talii")).toBeInTheDocument();
    });

    it("should render Anuluj and Utwórz talię buttons", () => {
      renderWithProviders(<CreateDeckDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /Anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Utwórz talię/i })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onOpenChange(false) when Anuluj is clicked", async () => {
      const onOpenChange = vi.fn();
      renderWithProviders(<CreateDeckDialog {...defaultProps} onOpenChange={onOpenChange} />);
      await userEvent.click(screen.getByRole("button", { name: /Anuluj/i }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("should call createDeck.mutateAsync and onSuccess when form is submitted with valid name", async () => {
      const mutateAsync = vi.fn().mockResolvedValue(undefined);
      vi.mocked(useDeckMutations).mockReturnValue({
        createDeck: {
          mutate: vi.fn(),
          mutateAsync,
          isPending: false,
          error: null,
        },
        updateDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
        deleteDeck: { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, error: null },
      });
      const onSuccess = vi.fn();
      const onOpenChange = vi.fn();
      renderWithProviders(
        <CreateDeckDialog {...defaultProps} onSuccess={onSuccess} onOpenChange={onOpenChange} />
      );
      await userEvent.type(screen.getByPlaceholderText("Nazwa talii"), "New Deck");
      await userEvent.click(screen.getByRole("button", { name: /Utwórz talię/i }));
      expect(mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ name: "New Deck", type: "manual" })
      );
      await vi.waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onSuccess).toHaveBeenCalled();
      });
    });
  });
});
