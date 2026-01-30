/**
 * RollbackConfirmDialog - Confirmation dialog for rolling back to previous version
 *
 * Used to confirm flashcard rollback operation in the flashcard detail view.
 */

import { Loader2, RotateCcw } from 'lucide-react';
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
import type { RollbackConfirmDialogProps } from './types';

/**
 * RollbackConfirmDialog component
 */
export function RollbackConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading,
}: RollbackConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5" />
            Przywróć poprzednią wersję
          </AlertDialogTitle>
          <AlertDialogDescription>
            Czy na pewno chcesz przywrócić poprzednią wersję tej fiszki? Obecna treść zostanie
            zastąpiona wersją sprzed ostatniej edycji. Ta operacja nie może być cofnięta.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Anuluj</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Przywracanie...
              </>
            ) : (
              'Przywróć'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
