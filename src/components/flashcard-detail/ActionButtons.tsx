/**
 * ActionButtons - Save and Delete action buttons
 *
 * Provides the main action buttons for the flashcard detail view.
 */

import { Save, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ActionButtonsProps } from './types';

/**
 * ActionButtons component for Save and Delete actions
 */
export function ActionButtons({
  onSave,
  onDelete,
  isSaving,
  isDeleting,
  isDirty,
  hasValidationErrors,
}: ActionButtonsProps) {
  const isSaveDisabled = !isDirty || hasValidationErrors || isSaving || isDeleting;
  const isDeleteDisabled = isSaving || isDeleting;

  return (
    <div className="flex items-center justify-end gap-3 pt-4">
      {/* Delete button */}
      <Button
        type="button"
        variant="outline"
        onClick={onDelete}
        disabled={isDeleteDisabled}
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        {isDeleting ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4 mr-2" />
        )}
        Usuń
      </Button>

      {/* Save button */}
      <Button
        type="button"
        onClick={onSave}
        disabled={isSaveDisabled}
      >
        {isSaving ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Zapisz
        {isDirty && !hasValidationErrors && (
          <span className="ml-1 text-xs opacity-70">(Ctrl+S)</span>
        )}
      </Button>
    </div>
  );
}
