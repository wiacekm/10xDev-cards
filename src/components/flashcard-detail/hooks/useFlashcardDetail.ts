/**
 * useFlashcardDetail - Main hook for flashcard detail view
 *
 * Provides data fetching, state management, validation, and mutations
 * for the flashcard detail/edit view.
 */

import { useState, useCallback, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { FlashcardDetailDTO, UpdateFlashcardCommand, TagDTO, TagsListResponseDTO } from "@/types";
import type { FlashcardFormState, FlashcardFormErrors, UseFlashcardDetailReturn } from "../types";
import { FLASHCARD_DETAIL_CONFIG } from "../types";
import { validateFront, validateBack, validateFlashcardForm } from "@/lib/validation/flashcard-detail.validation";

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Fetch a single flashcard by ID
 */
async function fetchFlashcard(id: string): Promise<FlashcardDetailDTO> {
  const response = await fetch(`/api/flashcards/${id}`);

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    if (response.status === 404) {
      throw new Error("Flashcard not found");
    }
    throw new Error("Failed to fetch flashcard");
  }

  return response.json();
}

/**
 * Update a flashcard
 */
async function updateFlashcardApi(id: string, data: UpdateFlashcardCommand): Promise<FlashcardDetailDTO> {
  const response = await fetch(`/api/flashcards/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    if (response.status === 404) {
      throw new Error("Flashcard not found");
    }
    if (response.status === 422) {
      const error = await response.json();
      throw new Error(error.error?.message || "Validation failed");
    }
    throw new Error("Failed to update flashcard");
  }

  return response.json();
}

/**
 * Delete a flashcard (soft delete)
 */
async function deleteFlashcardApi(id: string): Promise<void> {
  const response = await fetch(`/api/flashcards/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    if (response.status === 404) {
      throw new Error("Flashcard not found");
    }
    throw new Error("Failed to delete flashcard");
  }
}

/**
 * Fetch available tags
 */
async function fetchTags(): Promise<TagDTO[]> {
  const response = await fetch("/api/tags?is_active=true");

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    throw new Error("Failed to fetch tags");
  }

  const data: TagsListResponseDTO = await response.json();
  return data.tags;
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const flashcardDetailQueryKeys = {
  detail: (id: string) => ["flashcard", id] as const,
  tags: ["tags", "active"] as const,
};

// ============================================================================
// DRAFT STORAGE
// ============================================================================

function getDraftKey(flashcardId: string): string {
  return `${FLASHCARD_DETAIL_CONFIG.DRAFT_STORAGE_KEY_PREFIX}${flashcardId}`;
}

function saveDraftToStorage(flashcardId: string, state: FlashcardFormState): void {
  try {
    localStorage.setItem(getDraftKey(flashcardId), JSON.stringify(state));
  } catch (e) {
    // eslint-disable-next-line no-console -- draft save failure is non-fatal
    console.warn("Failed to save draft to localStorage:", e);
  }
}

function loadDraftFromStorage(flashcardId: string): FlashcardFormState | null {
  try {
    const stored = localStorage.getItem(getDraftKey(flashcardId));
    if (stored) {
      return JSON.parse(stored) as FlashcardFormState;
    }
  } catch (e) {
    // eslint-disable-next-line no-console -- draft load failure is non-fatal
    console.warn("Failed to load draft from localStorage:", e);
  }
  return null;
}

function clearDraftFromStorage(flashcardId: string): void {
  try {
    localStorage.removeItem(getDraftKey(flashcardId));
  } catch (e) {
    // eslint-disable-next-line no-console -- draft clear failure is non-fatal
    console.warn("Failed to clear draft from localStorage:", e);
  }
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Main hook for flashcard detail view
 */
export function useFlashcardDetail(flashcardId: string): UseFlashcardDetailReturn {
  const queryClient = useQueryClient();

  // Form state
  const [formState, setFormState] = useState<FlashcardFormState>({
    front: "",
    back: "",
    tag_ids: [],
    deck_ids: [],
  });

  // Original state for dirty checking
  const [originalState, setOriginalState] = useState<FlashcardFormState | null>(null);

  // Validation errors
  const [errors, setErrors] = useState<FlashcardFormErrors>({});

  // ========================================================================
  // QUERIES
  // ========================================================================

  // Fetch flashcard data
  const flashcardQuery = useQuery({
    queryKey: flashcardDetailQueryKeys.detail(flashcardId),
    queryFn: () => fetchFlashcard(flashcardId),
    retry: (failureCount, error) => {
      if (error instanceof Error && error.message === "Flashcard not found") {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Fetch available tags
  const tagsQuery = useQuery({
    queryKey: flashcardDetailQueryKeys.tags,
    queryFn: fetchTags,
    staleTime: 5 * 60_000, // 5 minutes
  });

  // ========================================================================
  // MUTATIONS
  // ========================================================================

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: UpdateFlashcardCommand) => updateFlashcardApi(flashcardId, data),
    onSuccess: (updatedFlashcard) => {
      // Update cache
      queryClient.setQueryData(flashcardDetailQueryKeys.detail(flashcardId), updatedFlashcard);

      // Invalidate flashcards list
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });

      // Update original state
      const newState: FlashcardFormState = {
        front: updatedFlashcard.front,
        back: updatedFlashcard.back,
        tag_ids: updatedFlashcard.tags.map((t) => t.id),
        deck_ids: updatedFlashcard.decks.map((d) => d.id),
      };
      setOriginalState(newState);

      // Clear draft
      clearDraftFromStorage(flashcardId);

      toast.success("Fiszka została zaktualizowana");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Nie udało się zaktualizować fiszki");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: () => deleteFlashcardApi(flashcardId),
    onSuccess: () => {
      // Invalidate flashcards list
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });

      // Clear draft
      clearDraftFromStorage(flashcardId);

      toast.success("Fiszka została usunięta");

      // Navigate to library (intentional global mutation after success)
      // eslint-disable-next-line react-compiler/react-compiler -- post-mutation redirect
      window.location.href = "/app/library";
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Nie udało się usunąć fiszki");
    },
  });

  // ========================================================================
  // INITIALIZE FORM STATE FROM FETCHED DATA
  // ========================================================================

  useEffect(() => {
    if (flashcardQuery.data && !originalState) {
      const flashcard = flashcardQuery.data;
      const initialState: FlashcardFormState = {
        front: flashcard.front,
        back: flashcard.back,
        tag_ids: flashcard.tags.map((t) => t.id),
        deck_ids: flashcard.decks.map((d) => d.id),
      };

      // Check for draft
      const draft = loadDraftFromStorage(flashcardId);
      if (draft) {
        // Check if draft is different from saved state
        const draftIsDifferent =
          draft.front !== initialState.front ||
          draft.back !== initialState.back ||
          JSON.stringify(draft.tag_ids) !== JSON.stringify(initialState.tag_ids);

        if (draftIsDifferent) {
          toast.info("Przywrócono niezapisany szkic", {
            action: {
              label: "Odrzuć",
              onClick: () => {
                setFormState(initialState);
                clearDraftFromStorage(flashcardId);
              },
            },
          });
          setFormState(draft);
        } else {
          setFormState(initialState);
          clearDraftFromStorage(flashcardId);
        }
      } else {
        setFormState(initialState);
      }

      setOriginalState(initialState);
    }
  }, [flashcardQuery.data, flashcardId, originalState]);

  // ========================================================================
  // COMPUTED VALUES
  // ========================================================================

  // Check if form is dirty
  const isDirty = useMemo(() => {
    if (!originalState) return false;

    return (
      formState.front !== originalState.front ||
      formState.back !== originalState.back ||
      JSON.stringify(formState.tag_ids.sort()) !== JSON.stringify(originalState.tag_ids.sort()) ||
      JSON.stringify(formState.deck_ids.sort()) !== JSON.stringify(originalState.deck_ids.sort())
    );
  }, [formState, originalState]);

  // Check if rollback is available
  const canRollback = useMemo(() => {
    return flashcardQuery.data?.has_backup ?? false;
  }, [flashcardQuery.data]);

  // ========================================================================
  // FORM ACTIONS
  // ========================================================================

  // Update a single field
  const updateField = useCallback(<K extends keyof FlashcardFormState>(field: K, value: FlashcardFormState[K]) => {
    setFormState((prev) => ({ ...prev, [field]: value }));

    // Real-time validation for content fields
    if (field === "front") {
      const error = validateFront(value as string);
      setErrors((prev) => ({ ...prev, front: error }));
    } else if (field === "back") {
      const error = validateBack(value as string);
      setErrors((prev) => ({ ...prev, back: error }));
    }
  }, []);

  // Reset form to original state
  const resetForm = useCallback(() => {
    if (originalState) {
      setFormState(originalState);
      setErrors({});
      clearDraftFromStorage(flashcardId);
    }
  }, [originalState, flashcardId]);

  // Validate entire form
  const validateForm = useCallback((): boolean => {
    const result = validateFlashcardForm(formState);

    if (!result.success) {
      setErrors(result.errors as FlashcardFormErrors);
      return false;
    }

    setErrors({});
    return true;
  }, [formState]);

  // ========================================================================
  // API ACTIONS
  // ========================================================================

  // Save flashcard
  const saveFlashcard = useCallback(async (): Promise<void> => {
    if (!validateForm()) {
      toast.error("Popraw błędy w formularzu");
      return;
    }

    const updateData: UpdateFlashcardCommand = {};

    if (originalState && formState.front !== originalState.front) {
      updateData.front = formState.front;
    }
    if (originalState && formState.back !== originalState.back) {
      updateData.back = formState.back;
    }
    if (originalState && JSON.stringify(formState.tag_ids.sort()) !== JSON.stringify(originalState.tag_ids.sort())) {
      updateData.tag_ids = formState.tag_ids;
    }

    // Only call API if there are changes
    if (Object.keys(updateData).length === 0) {
      toast.info("Brak zmian do zapisania");
      return;
    }

    await updateMutation.mutateAsync(updateData);
  }, [formState, originalState, validateForm, updateMutation]);

  // Delete flashcard
  const deleteFlashcard = useCallback(async (): Promise<void> => {
    await deleteMutation.mutateAsync();
  }, [deleteMutation]);

  // Rollback flashcard (placeholder - endpoint not implemented)
  const rollbackFlashcard = useCallback(async (): Promise<void> => {
    // TODO: Implement when POST /api/flashcards/:id/rollback endpoint is available
    toast.error("Funkcja przywracania poprzedniej wersji nie jest jeszcze dostępna");
  }, []);

  // ========================================================================
  // DRAFT FUNCTIONS
  // ========================================================================

  const saveDraft = useCallback(() => {
    if (isDirty) {
      saveDraftToStorage(flashcardId, formState);
    }
  }, [flashcardId, formState, isDirty]);

  const loadDraft = useCallback((): FlashcardFormState | null => {
    return loadDraftFromStorage(flashcardId);
  }, [flashcardId]);

  const clearDraft = useCallback(() => {
    clearDraftFromStorage(flashcardId);
  }, [flashcardId]);

  // Auto-save draft
  useEffect(() => {
    if (!isDirty) return;

    const timer = setTimeout(() => {
      saveDraftToStorage(flashcardId, formState);
    }, FLASHCARD_DETAIL_CONFIG.AUTO_SAVE_DRAFT_MS);

    return () => clearTimeout(timer);
  }, [flashcardId, formState, isDirty]);

  // ========================================================================
  // RETURN
  // ========================================================================

  return {
    // Data
    flashcard: flashcardQuery.data ?? null,
    formState,
    errors,
    availableTags: tagsQuery.data ?? [],

    // UI State
    isLoading: flashcardQuery.isLoading,
    isSaving: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isRollingBack: false,
    isDirty,
    canRollback,

    // Form actions
    updateField,
    resetForm,

    // API actions
    saveFlashcard,
    deleteFlashcard,
    rollbackFlashcard,

    // Validation
    validateForm,

    // Draft
    saveDraft,
    loadDraft,
    clearDraft,
  };
}
