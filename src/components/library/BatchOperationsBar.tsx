/**
 * BatchOperationsBar - Toolbar for bulk operations on selected flashcards
 *
 * Displays when at least one flashcard is selected.
 * Provides buttons for bulk delete and add to deck operations.
 */

import { Trash2, FolderPlus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BatchOperationsBarProps } from "./types";

export function BatchOperationsBar({
  selectedCount,
  onBulkDelete,
  onAddToDeck,
  onDeselectAll,
  isDeleting,
  isAddingToDeck,
}: BatchOperationsBarProps) {
  /**
   * Format selected count text
   */
  const selectedText =
    selectedCount === 1
      ? "1 fiszka zaznaczona"
      : selectedCount < 5
        ? `${selectedCount} fiszki zaznaczone`
        : `${selectedCount} fiszek zaznaczonych`;

  return (
    <div
      className="sticky top-0 z-10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 p-4 bg-muted/95 backdrop-blur-sm rounded-lg border shadow-sm"
      role="toolbar"
      aria-label="Operacje na zaznaczonych fiszkach"
      data-testid="library-batch-bar"
    >
      {/* Selected count */}
      <span className="text-sm font-medium text-center sm:text-left" aria-live="polite">
        {selectedText}
      </span>

      {/* Spacer - hidden on mobile */}
      <div className="hidden sm:block flex-1" />

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {/* Add to deck button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onAddToDeck}
          disabled={isAddingToDeck || isDeleting}
          aria-label={`Dodaj ${selectedCount} fiszek do talii`}
        >
          {isAddingToDeck ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FolderPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Dodaj do talii
        </Button>

        {/* Delete button */}
        <Button
          variant="destructive"
          size="sm"
          onClick={onBulkDelete}
          disabled={isDeleting || isAddingToDeck}
          aria-label={`Usuń ${selectedCount} zaznaczonych fiszek`}
        >
          {isDeleting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Usuń zaznaczone
        </Button>

        {/* Deselect all button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onDeselectAll}
          disabled={isDeleting || isAddingToDeck}
          aria-label="Odznacz wszystkie fiszki"
        >
          <X className="mr-2 h-4 w-4" aria-hidden="true" />
          Odznacz
        </Button>
      </div>
    </div>
  );
}
