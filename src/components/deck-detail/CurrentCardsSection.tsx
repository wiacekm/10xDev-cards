/**
 * CurrentCardsSection - Section displaying cards currently in the deck
 *
 * Shows a table of flashcards with ability to remove them from the deck.
 */

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CurrentCardsSectionProps, FlashcardListItemDTO } from "./types";
import { useRemoveCard } from "./hooks/useRemoveCard";
import { CurrentCardsTable } from "./CurrentCardsTable";
import { RemoveCardConfirmDialog } from "./RemoveCardConfirmDialog";

/**
 * Section displaying current cards in the deck
 */
export function CurrentCardsSection({
  deckId,
  cards,
  isLoading,
  onCardRemoved,
}: CurrentCardsSectionProps) {
  // Remove card hook
  const { removeCard, isRemoving, removingCardId } = useRemoveCard(deckId);

  // Dialog state for remove confirmation
  const [cardToRemove, setCardToRemove] = useState<FlashcardListItemDTO | null>(null);

  /**
   * Handle row click - navigate to flashcard detail
   */
  const handleRowClick = (cardId: string) => {
    window.location.href = `/app/library/${cardId}`;
  };

  /**
   * Handle remove button click - open confirmation dialog
   */
  const handleRemoveClick = (cardId: string) => {
    const card = cards.find((c) => c.id === cardId);
    if (card) {
      setCardToRemove(card);
    }
  };

  /**
   * Handle remove confirmation
   */
  const handleConfirmRemove = async () => {
    if (!cardToRemove) return;

    await removeCard(cardToRemove.id);
    setCardToRemove(null);
    onCardRemoved();
  };

  /**
   * Handle dialog close
   */
  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setCardToRemove(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Fiszki w talii {!isLoading && `(${cards.length})`}
          </CardTitle>
          <CardDescription>
            Fiszki przypisane do tej talii. Kliknij wiersz, aby przejść do szczegółów fiszki.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Ładowanie fiszek...</span>
            </div>
          ) : cards.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Ta talia nie zawiera jeszcze żadnych fiszek.</p>
              <p className="text-sm mt-2">Wyszukaj i dodaj fiszki powyżej.</p>
            </div>
          ) : (
            <CurrentCardsTable
              cards={cards}
              onRowClick={handleRowClick}
              onRemoveClick={handleRemoveClick}
              removingCardId={removingCardId}
            />
          )}
        </CardContent>
      </Card>

      {/* Remove confirmation dialog */}
      <RemoveCardConfirmDialog
        open={!!cardToRemove}
        onOpenChange={handleDialogClose}
        onConfirm={handleConfirmRemove}
        isLoading={isRemoving}
        cardFront={cardToRemove?.front ?? ""}
      />
    </>
  );
}
