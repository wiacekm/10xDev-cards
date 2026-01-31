/**
 * BatchActionBar - Action bar for batch card operations
 *
 * Sticky bar with:
 * - Select all checkbox
 * - Selected count badge
 * - Save and Cancel buttons
 */

import * as React from "react";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import type { BatchActionBarProps } from "./types";

/**
 * BatchActionBar component
 *
 * @param totalCount - Total number of cards
 * @param selectedCount - Number of selected cards
 * @param allSelected - Whether all cards are selected
 * @param onSelectAllChange - Callback when select all changes
 * @param onSave - Callback to save selected cards
 * @param onCancel - Callback to cancel and discard
 * @param isSaving - Whether save is in progress
 */
export function BatchActionBar({
  totalCount,
  selectedCount,
  allSelected,
  onSelectAllChange,
  onSave,
  onCancel,
  isSaving,
}: BatchActionBarProps) {
  const canSave = selectedCount > 0 && !isSaving;

  /**
   * Handle select all checkbox change
   */
  const handleSelectAllChange = React.useCallback(
    (checked: boolean) => {
      onSelectAllChange(checked);
    },
    [onSelectAllChange]
  );

  return (
    <div
      className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b"
      data-testid="generate-batch-action-bar"
    >
      <div className="flex items-center justify-between gap-4 py-3">
        {/* Left side: Select all + count */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="select-all"
              checked={allSelected}
              onCheckedChange={handleSelectAllChange}
              disabled={isSaving}
              aria-label="Select all cards"
            />
            <label htmlFor="select-all" className="text-sm font-medium cursor-pointer select-none">
              Select all
            </label>
          </div>

          <Badge variant="secondary" className="font-normal">
            {selectedCount} of {totalCount} selected
          </Badge>
        </div>

        {/* Right side: Action buttons */}
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onCancel} disabled={isSaving} data-testid="generate-cancel-button">
            <X className="mr-2 h-4 w-4" />
            Cancel
          </Button>

          <Button onClick={onSave} disabled={!canSave} data-testid="generate-save-selected-button">
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Selected ({selectedCount})
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
