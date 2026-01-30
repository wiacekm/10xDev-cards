/**
 * RemoveCardConfirmDialog - Confirmation dialog for removing a card from deck
 *
 * Uses AlertDialog from shadcn/ui for accessibility.
 * Informs user that the card will remain in the library.
 */

import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { RemoveCardConfirmDialogProps } from "./types";

/**
 * Truncate text for display in dialog
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

/**
 * Confirmation dialog for removing a card from the deck
 */
export function RemoveCardConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading,
  cardFront,
}: RemoveCardConfirmDialogProps) {
  const truncatedFront = truncateText(cardFront, 100);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usuń fiszkę z talii?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                Fiszka zostanie usunięta z tej talii, ale <strong>pozostanie w Twojej bibliotece</strong>.
              </p>
              {cardFront && (
                <div className="rounded-md bg-muted p-3 text-sm">
                  <p className="font-medium text-foreground">{truncatedFront}</p>
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Usuwanie...
              </>
            ) : (
              "Usuń z talii"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
