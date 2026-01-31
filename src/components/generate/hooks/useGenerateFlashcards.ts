/**
 * useGenerateFlashcards - Central hook for flashcard generation flow
 *
 * Manages the entire state machine for:
 * - Form data handling
 * - AI generation API calls
 * - Card selection and editing
 * - Batch save operations
 */

import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import type {
  GenerateFlashcardsCommand,
  GenerateFlashcardsResponseDTO,
  SaveBatchCommand,
  SaveBatchResponseDTO,
  TagDTO,
  BatchCardData,
} from "../../../types";
import type {
  GenerationViewState,
  GenerationFormData,
  EditableGeneratedCard,
  UseGenerateFlashcardsReturn,
} from "../types";
import { FORM_CONSTRAINTS } from "../types";
import { validateEditedCard } from "../validation";

/**
 * Transform GeneratedCardDTO to EditableGeneratedCard
 */
function transformToEditableCard(
  card: GenerateFlashcardsResponseDTO["cards"][number],
  index: number
): EditableGeneratedCard {
  return {
    ...card,
    index,
    isSelected: true, // All cards selected by default
    editedFront: card.front,
    editedBack: card.back,
    editedTags: [...card.suggested_tags],
    isDirty: false,
    validationErrors: {},
  };
}

/**
 * Create initial form data
 */
function createInitialFormData(): GenerationFormData {
  return {
    inputText: "",
    language: FORM_CONSTRAINTS.LANGUAGE_DEFAULT,
    count: FORM_CONSTRAINTS.COUNT_DEFAULT,
    selectedTagIds: [],
  };
}

/**
 * Hook for managing the entire flashcard generation flow
 *
 * @param initialTags - Initial list of available tags
 * @returns Complete state and actions for generation flow
 */
export function useGenerateFlashcards(initialTags: TagDTO[] = []): UseGenerateFlashcardsReturn {
  void initialTags; // Reserved for future use (e.g. pre-selecting tags)
  // View state
  const [viewState, setViewState] = useState<GenerationViewState>("idle");

  // Form data
  const [formData, setFormDataState] = useState<GenerationFormData>(createInitialFormData);

  // Generated cards
  const [batchId, setBatchId] = useState<string | null>(null);
  const [cards, setCards] = useState<EditableGeneratedCard[]>([]);

  // Operation states
  const [error, setError] = useState<string | null>(null);

  // ============================================================================
  // FORM DATA MANAGEMENT
  // ============================================================================

  const setFormData = useCallback((data: Partial<GenerationFormData>) => {
    setFormDataState((prev) => ({ ...prev, ...data }));
  }, []);

  // ============================================================================
  // CARD MANAGEMENT
  // ============================================================================

  /**
   * Update a single card's properties
   */
  const updateCard = useCallback((index: number, updates: Partial<EditableGeneratedCard>) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.index !== index) return card;

        const updatedCard = { ...card, ...updates };

        // Check if card was actually edited
        const isDirty =
          updatedCard.editedFront !== card.front ||
          updatedCard.editedBack !== card.back ||
          JSON.stringify(updatedCard.editedTags) !== JSON.stringify(card.suggested_tags);

        // Validate the edited content
        const validationErrors = validateEditedCard(updatedCard.editedFront, updatedCard.editedBack);

        return {
          ...updatedCard,
          isDirty,
          validationErrors,
        };
      })
    );
  }, []);

  /**
   * Toggle selection state of a single card
   */
  const toggleCardSelection = useCallback((index: number) => {
    setCards((prev) => prev.map((card) => (card.index === index ? { ...card, isSelected: !card.isSelected } : card)));
  }, []);

  /**
   * Select or deselect all cards
   */
  const selectAllCards = useCallback((selected: boolean) => {
    setCards((prev) => prev.map((card) => ({ ...card, isSelected: selected })));
  }, []);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  /**
   * Get only selected cards
   */
  const selectedCards = useMemo(() => cards.filter((card) => card.isSelected), [cards]);

  /**
   * Count of selected cards
   */
  const selectedCount = useMemo(() => selectedCards.length, [selectedCards]);

  /**
   * Check if any selected card has validation errors
   */
  const hasValidationErrors = useMemo(
    () =>
      selectedCards.some(
        (card) => card.validationErrors.front !== undefined || card.validationErrors.back !== undefined
      ),
    [selectedCards]
  );

  /**
   * Check if currently generating
   */
  const isGenerating = viewState === "generating";

  /**
   * Check if currently saving
   */
  const isSaving = viewState === "saving";

  // ============================================================================
  // API ACTIONS
  // ============================================================================

  /**
   * Generate flashcards from input text
   * @param overrideFormData - Optional form data to use (avoids state timing issues)
   */
  const generate = useCallback(
    async (overrideFormData?: GenerationFormData) => {
      try {
        setViewState("generating");
        setError(null);

        // Use override data if provided, otherwise use current state
        const dataToUse = overrideFormData || formData;

        const command: GenerateFlashcardsCommand = {
          input_text: dataToUse.inputText,
          language: dataToUse.language,
          count: dataToUse.count,
          available_tag_ids: dataToUse.selectedTagIds,
        };

        const response = await fetch("/api/flashcards/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));

          if (response.status === 401) {
            window.location.href = "/login";
            return;
          }

          if (response.status === 429) {
            const resetAt = errorData?.error?.details?.reset_at;
            setError(
              `Rate limit exceeded. ${resetAt ? `Resets at ${new Date(resetAt).toLocaleTimeString()}` : "Please try again later."}`
            );
            toast.error("Rate limit exceeded", {
              description: "You have reached your daily generation limit.",
            });
            setViewState("idle");
            return;
          }

          if (response.status === 503) {
            setError("AI service temporarily unavailable. Please try again in a moment.");
            toast.error("AI Service Unavailable", {
              description: "Please try again in a moment.",
            });
            setViewState("idle");
            return;
          }

          throw new Error(errorData?.error?.message || "Failed to generate flashcards");
        }

        const data: GenerateFlashcardsResponseDTO = await response.json();

        // Transform cards to editable format
        const editableCards = data.cards.map((card, index) => transformToEditableCard(card, index));

        setBatchId(data.batch_id);
        setCards(editableCards);
        setViewState("reviewing");

        toast.success(`Generated ${data.cards.length} flashcards`, {
          description: `Used ${data.tokens_used.toLocaleString()} tokens.`,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to generate flashcards";
        setError(message);
        toast.error("Generation failed", { description: message });
        setViewState("idle");
        // eslint-disable-next-line no-console -- log for debugging generation errors
        console.error("Error generating flashcards:", err);
      }
    },
    [formData]
  );

  /**
   * Save selected flashcards
   */
  const saveSelected = useCallback(async () => {
    if (selectedCount === 0) {
      toast.error("No cards selected", {
        description: "Please select at least one card to save.",
      });
      return;
    }

    if (hasValidationErrors) {
      toast.error("Validation errors", {
        description: "Please fix all validation errors before saving.",
      });
      return;
    }

    if (!batchId) {
      toast.error("Session expired", {
        description: "Please generate flashcards again.",
      });
      setViewState("idle");
      return;
    }

    try {
      setViewState("saving");
      setError(null);

      const cardsToSave: BatchCardData[] = selectedCards.map((card) => ({
        front: card.editedFront.trim(),
        back: card.editedBack.trim(),
        tag_ids: card.editedTags.map((tag) => tag.id),
        source_metadata: card.source,
      }));

      const command: SaveBatchCommand = {
        batch_id: batchId,
        cards: cardsToSave,
      };

      const response = await fetch("/api/flashcards/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(command),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }

        if (response.status === 404) {
          setError("Session expired. Please generate flashcards again.");
          toast.error("Session expired", {
            description: "Please generate flashcards again.",
          });
          reset();
          return;
        }

        throw new Error(errorData?.error?.message || "Failed to save flashcards");
      }

      const data: SaveBatchResponseDTO = await response.json();

      toast.success(`Saved ${data.created} flashcards!`, {
        description: "Your flashcards have been added to your library.",
        action: {
          label: "View Library",
          onClick: () => {
            window.location.href = "/app/library";
          },
        },
      });

      // Reset to idle state after successful save
      reset();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save flashcards";
      setError(message);
      toast.error("Save failed", { description: message });
      setViewState("reviewing");
      // eslint-disable-next-line no-console -- log for debugging save errors
      console.error("Error saving flashcards:", err);
    }
  }, [batchId, selectedCards, selectedCount, hasValidationErrors, reset]);

  /**
   * Cancel current operation and return to idle
   */
  const cancel = useCallback(() => {
    setBatchId(null);
    setCards([]);
    setViewState("idle");
    setError(null);
  }, []);

  /**
   * Reset entire state to initial
   */
  const reset = useCallback(() => {
    setFormDataState(createInitialFormData());
    setBatchId(null);
    setCards([]);
    setViewState("idle");
    setError(null);
  }, []);

  return {
    // View state
    viewState,

    // Form data
    formData,
    setFormData,

    // Generated cards
    batchId,
    cards,
    updateCard,
    toggleCardSelection,
    selectAllCards,

    // Computed
    selectedCards,
    selectedCount,
    hasValidationErrors,

    // Actions
    generate,
    saveSelected,
    cancel,
    reset,

    // Operation state
    isGenerating,
    isSaving,
    error,
  };
}
