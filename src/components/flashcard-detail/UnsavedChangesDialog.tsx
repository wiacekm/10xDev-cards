/**
 * UnsavedChangesDialog - Warning dialog for unsaved changes
 *
 * Displayed when user tries to navigate away with unsaved changes.
 */

import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { UnsavedChangesDialogProps } from './types';

/**
 * UnsavedChangesDialog component
 */
export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onConfirmLeave,
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Niezapisane zmiany
          </AlertDialogTitle>
          <AlertDialogDescription>
            Masz niezapisane zmiany w formularzu. Czy na pewno chcesz opuścić tę stronę? Wszystkie
            niezapisane zmiany zostaną utracone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Zostań</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirmLeave}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Opuść stronę
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
