/**
 * AddToDeckDialog - Dialog for adding selected flashcards to a deck
 *
 * Allows user to select a manual deck to add flashcards to.
 */

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AddToDeckDialogProps } from './types';

export function AddToDeckDialog({
  open,
  onOpenChange,
  availableDecks,
  onConfirm,
  isLoading,
  selectedCount,
}: AddToDeckDialogProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');

  /**
   * Handle dialog open change - reset selection when closing
   */
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedDeckId('');
    }
    onOpenChange(open);
  };

  /**
   * Handle confirm action
   */
  const handleConfirm = () => {
    if (selectedDeckId) {
      onConfirm(selectedDeckId);
    }
  };

  /**
   * Format description based on count
   */
  const getDescription = () => {
    if (selectedCount === 1) {
      return 'Wybierz talię, do której chcesz dodać tę fiszkę.';
    }
    return `Wybierz talię, do której chcesz dodać ${selectedCount} fiszek.`;
  };

  /**
   * Check if there are any available decks
   */
  const hasDecks = availableDecks.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dodaj do talii</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>

        {hasDecks ? (
          <div className="py-4">
            <Select value={selectedDeckId} onValueChange={setSelectedDeckId}>
              <SelectTrigger aria-label="Wybierz talię">
                <SelectValue placeholder="Wybierz talię..." />
              </SelectTrigger>
              <SelectContent>
                {availableDecks.map((deck) => (
                  <SelectItem key={deck.id} value={deck.id}>
                    {deck.name}
                    <span className="text-muted-foreground ml-2">
                      ({deck.card_count} kart)
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            <p>Nie masz jeszcze żadnych talii.</p>
            <p className="text-sm mt-1">Utwórz talię, aby móc dodawać do niej fiszki.</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isLoading}>
            Anuluj
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedDeckId || isLoading || !hasDecks}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Dodawanie...
              </>
            ) : (
              'Dodaj'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
