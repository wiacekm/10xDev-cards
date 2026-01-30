/**
 * DynamicDeckContent - Container for dynamic deck specific functionality
 *
 * Contains section for editing tag filters with live card count preview.
 */

import { useState, useEffect } from "react";
import { toast } from "sonner";
import type { DynamicDeckContentProps } from "./types";
import { useUpdateDeck } from "./hooks/useUpdateDeck";
import { FiltersEditorSection } from "./FiltersEditorSection";

/**
 * Content container for dynamic deck filter management
 */
export function DynamicDeckContent({
  deckId,
  currentFilter,
  availableTags,
  onFiltersSaved,
}: DynamicDeckContentProps) {
  // Initialize selected tags from current filter
  const initialTagIds = currentFilter?.tag_ids ?? [];
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds);

  // Track if filters have changed
  const [isDirty, setIsDirty] = useState(false);

  // Update deck hook
  const { updateDeck, isUpdating } = useUpdateDeck(deckId);

  // Sync with external filter changes (e.g., after save)
  useEffect(() => {
    const newTagIds = currentFilter?.tag_ids ?? [];
    setSelectedTagIds(newTagIds);
    setIsDirty(false);
  }, [currentFilter]);

  /**
   * Handle tag selection change
   */
  const handleTagsChange = (tagIds: string[]) => {
    setSelectedTagIds(tagIds);

    // Check if changed from initial
    const initialSet = new Set(initialTagIds);
    const newSet = new Set(tagIds);
    const hasChanged =
      initialSet.size !== newSet.size ||
      [...initialSet].some((id) => !newSet.has(id));

    setIsDirty(hasChanged);
  };

  /**
   * Handle save filters
   */
  const handleSaveFilters = async () => {
    if (selectedTagIds.length === 0) {
      toast.error("Wybierz co najmniej jeden tag");
      return;
    }

    try {
      await updateDeck({
        filter: { tag_ids: selectedTagIds },
      });
      setIsDirty(false);
      onFiltersSaved();
    } catch {
      // Error is handled in useUpdateDeck
    }
  };

  return (
    <FiltersEditorSection
      availableTags={availableTags}
      selectedTagIds={selectedTagIds}
      onTagsChange={handleTagsChange}
      onSave={handleSaveFilters}
      isSaving={isUpdating}
      isDirty={isDirty}
    />
  );
}
