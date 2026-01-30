/**
 * FiltersEditorSection – Unit tests
 *
 * Tests rendering (title, tags selector, count message, save button) and callbacks.
 * useDynamicDeckCount is mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { FiltersEditorSection } from "./FiltersEditorSection";
import type { TagDTO } from "./types";

vi.mock("@/components/decks/hooks/useDecksQuery", () => ({
  useDynamicDeckCount: vi.fn(),
}));

import { useDynamicDeckCount } from "@/components/decks/hooks/useDecksQuery";

const createTag = (id: string, name: string): TagDTO => ({ id, name });

describe("FiltersEditorSection", () => {
  const defaultProps = {
    availableTags: [createTag("t1", "Tag1"), createTag("t2", "Tag2")],
    selectedTagIds: [] as string[],
    onTagsChange: vi.fn(),
    onSave: vi.fn(),
    isSaving: false,
    isDirty: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDynamicDeckCount).mockReturnValue({
      count: null,
      isLoading: false,
      error: null,
    });
  });

  describe("Rendering – structure", () => {
    it("should render card title and description", () => {
      renderWithProviders(<FiltersEditorSection {...defaultProps} />);

      expect(screen.getByText("Filtry talii")).toBeInTheDocument();
      expect(
        screen.getByText(/wybierz tagi, które określają jakie fiszki należą do tej talii/i)
      ).toBeInTheDocument();
    });

    it("should render Tagi label", () => {
      const { container } = renderWithProviders(<FiltersEditorSection {...defaultProps} />);
      const label = container.querySelector("label");
      expect(label).toBeInTheDocument();
      expect(label).toHaveTextContent("Tagi");
    });

    it("should render Zapisz filtry button", () => {
      renderWithProviders(<FiltersEditorSection {...defaultProps} />);
      expect(screen.getByRole("button", { name: /zapisz filtry/i })).toBeInTheDocument();
    });
  });

  describe("Rendering – count message", () => {
    it("should show matching count when selectedTagIds and count are set", () => {
      vi.mocked(useDynamicDeckCount).mockReturnValue({
        count: 5,
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} />
      );

      expect(screen.getByText(/fiszek pasuje do wybranych tagów/i)).toBeInTheDocument();
      expect(screen.getByText("5")).toBeInTheDocument();
    });

    it("should show singular form for 1 match", () => {
      vi.mocked(useDynamicDeckCount).mockReturnValue({
        count: 1,
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} />
      );

      expect(screen.getByText(/fiszka pasuje do wybranych tagów/i)).toBeInTheDocument();
    });

    it("should show no match message when count is 0", () => {
      vi.mocked(useDynamicDeckCount).mockReturnValue({
        count: 0,
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} />
      );

      expect(
        screen.getByText(/brak fiszek pasujących do wybranych tagów/i)
      ).toBeInTheDocument();
    });
  });

  describe("Rendering – save button state", () => {
    it("should disable save when no tags selected", () => {
      renderWithProviders(<FiltersEditorSection {...defaultProps} />);
      expect(screen.getByRole("button", { name: /zapisz filtry/i })).toBeDisabled();
    });

    it("should disable save when not dirty", () => {
      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} isDirty={false} />
      );
      expect(screen.getByRole("button", { name: /zapisz filtry/i })).toBeDisabled();
    });

    it("should enable save when tags selected and dirty", () => {
      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} isDirty={true} />
      );
      expect(screen.getByRole("button", { name: /zapisz filtry/i })).not.toBeDisabled();
    });

    it("should show Zapisywanie... when isSaving", () => {
      renderWithProviders(
        <FiltersEditorSection {...defaultProps} selectedTagIds={["t1"]} isDirty={true} isSaving={true} />
      );
      expect(screen.getByRole("button", { name: /zapisywanie/i })).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onSave when save button is clicked", async () => {
      const onSave = vi.fn();
      const user = userEvent.setup();

      renderWithProviders(
        <FiltersEditorSection
          {...defaultProps}
          selectedTagIds={["t1"]}
          isDirty={true}
          onSave={onSave}
        />
      );

      await user.click(screen.getByRole("button", { name: /zapisz filtry/i }));

      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });
});
