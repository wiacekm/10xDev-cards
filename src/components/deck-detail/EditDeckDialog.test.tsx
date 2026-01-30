/**
 * EditDeckDialog – Unit tests
 *
 * Tests form population when open, validation, submit (updateDeck), and cancel.
 * useUpdateDeck is mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { EditDeckDialog } from "./EditDeckDialog";
import type { EditDeckDialogProps } from "./types";
import type { DeckDetailDTO } from "./types";

vi.mock("./hooks/useUpdateDeck", () => ({
  useUpdateDeck: vi.fn(),
}));

import { useUpdateDeck } from "./hooks/useUpdateDeck";

const createDeck = (overrides: Partial<DeckDetailDTO> = {}): DeckDetailDTO => ({
  id: "deck-1",
  name: "My Deck",
  description: "My description",
  type: "manual",
  card_count: 0,
  due_count: 0,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

describe("EditDeckDialog", () => {
  const defaultProps: EditDeckDialogProps = {
    open: true,
    onOpenChange: vi.fn(),
    deck: createDeck(),
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useUpdateDeck).mockReturnValue({
      updateDeck: vi.fn().mockResolvedValue(undefined),
      isUpdating: false,
    });
  });

  describe("Rendering – when open", () => {
    it("should render dialog title and form with deck name and description", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);

      expect(screen.getByRole("dialog", { name: /edytuj talię/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/nazwa/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/opis/i)).toBeInTheDocument();
      const nameInput = screen.getByPlaceholderText("Nazwa talii");
      expect(nameInput).toHaveValue("My Deck");
      const descInput = screen.getByPlaceholderText("Opcjonalny opis talii");
      expect(descInput).toHaveValue("My description");
    });

    it("should render type badge", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);
      expect(screen.getByText("Ręczna")).toBeInTheDocument();
    });

    it("should render Anuluj and Zapisz zmiany buttons", () => {
      renderWithProviders(<EditDeckDialog {...defaultProps} />);
      expect(screen.getByRole("button", { name: /anuluj/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /zapisz zmiany/i })).toBeInTheDocument();
    });
  });

  describe("User interactions – cancel", () => {
    it("should call onOpenChange(false) when Anuluj is clicked", async () => {
      const onOpenChange = vi.fn();
      const user = userEvent.setup();
      renderWithProviders(<EditDeckDialog {...defaultProps} onOpenChange={onOpenChange} />);

      await user.click(screen.getByRole("button", { name: /anuluj/i }));

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe("User interactions – submit", () => {
    it("should call updateDeck with changed name and onSuccess when form is submitted", async () => {
      const updateDeck = vi.fn().mockResolvedValue(undefined);
      const onSuccess = vi.fn();
      const onOpenChange = vi.fn();
      vi.mocked(useUpdateDeck).mockReturnValue({ updateDeck, isUpdating: false });

      const user = userEvent.setup();
      renderWithProviders(
        <EditDeckDialog
          {...defaultProps}
          onOpenChange={onOpenChange}
          onSuccess={onSuccess}
        />
      );

      const nameInput = screen.getByPlaceholderText("Nazwa talii");
      await user.clear(nameInput);
      await user.type(nameInput, "New Name");
      await user.click(screen.getByRole("button", { name: /zapisz zmiany/i }));

      expect(updateDeck).toHaveBeenCalledWith(expect.objectContaining({ name: "New Name" }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(onSuccess).toHaveBeenCalled();
    });
  });
});
