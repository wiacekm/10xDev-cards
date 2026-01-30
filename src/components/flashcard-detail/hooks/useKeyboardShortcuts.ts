/**
 * useKeyboardShortcuts - Hook for handling keyboard shortcuts
 *
 * Provides keyboard shortcut handling for the flashcard detail view.
 * Supports Ctrl+S for save and Ctrl+E for toggle mode.
 */

import { useEffect, useCallback } from 'react';
import type { UseKeyboardShortcutsOptions } from '../types';

/**
 * Hook for handling keyboard shortcuts in the flashcard detail view
 *
 * Supported shortcuts:
 * - Ctrl+S / Cmd+S: Save flashcard
 * - Ctrl+E / Cmd+E: Toggle edit/preview mode (if onToggleMode provided)
 *
 * @param options - Configuration options for the shortcuts
 */
export function useKeyboardShortcuts({
  onSave,
  onToggleMode,
  disabled = false,
}: UseKeyboardShortcutsOptions): void {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;

      // Check for Ctrl (Windows/Linux) or Cmd (Mac)
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      if (!isCtrlOrCmd) return;

      // Ctrl+S / Cmd+S - Save
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        onSave();
        return;
      }

      // Ctrl+E / Cmd+E - Toggle mode
      if ((e.key === 'e' || e.key === 'E') && onToggleMode) {
        e.preventDefault();
        onToggleMode();
        return;
      }
    },
    [disabled, onSave, onToggleMode]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
}
