/**
 * DeleteConfirmDialog - Confirmation dialog for deleting flashcards
 *
 * Used for both single and bulk delete operations.
 */

import { Loader2 } from 'lucide-react';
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
import type { DeleteConfirmDialogProps } from './types';

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  count,
  isLoading,
}: DeleteConfirmDialogProps) {
  /**
   * Format description based on count
   */
  const getDescription = () => {
    if (count === 1) {
      return 'Czy na pewno chcesz usunąć tę fiszkę? Ta operacja jest nieodwracalna.';
    }
    return `Czy na pewno chcesz usunąć ${count} fiszek? Ta operacja jest nieodwracalna.`;
  };

  /**
   * Format title based on count
   */
  const getTitle = () => {
    if (count === 1) {
      return 'Usuń fiszkę';
    }
    return `Usuń ${count} fiszek`;
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{getTitle()}</AlertDialogTitle>
          <AlertDialogDescription>{getDescription()}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Usuwanie...
              </>
            ) : (
              'Usuń'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
