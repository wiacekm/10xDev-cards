/**
 * ManualDeckContent - Container for manual deck specific functionality
 *
 * Contains sections for adding cards and viewing/removing current cards.
 */

import { useMemo } from "react";
import type { ManualDeckContentProps, FlashcardListItemDTO } from "./types";
import { useDeckDetail } from "./hooks/useDeckDetail";
import { AddCardsSection } from "./AddCardsSection";
import { CurrentCardsSection } from "./CurrentCardsSection";

/**
 * Content container for manual deck management
 */
export function ManualDeckContent({ deckId, onCardsUpdated }: ManualDeckContentProps) {
  // Fetch current cards in the deck
  const { cards, isLoading } = useDeckDetail(deckId);

  // Extract card IDs for filtering search results
  const currentCardIds = useMemo(() => cards.map((card) => card.id), [cards]);

  // Handle cards added - trigger refresh
  const handleCardsAdded = (count: number) => {
    onCardsUpdated();
  };

  // Handle card removed - trigger refresh
  const handleCardRemoved = () => {
    onCardsUpdated();
  };

  return (
    <div className="space-y-8">
      {/* Add Cards Section */}
      <AddCardsSection
        deckId={deckId}
        currentCardIds={currentCardIds}
        onCardsAdded={handleCardsAdded}
      />

      {/* Current Cards Section */}
      <CurrentCardsSection
        deckId={deckId}
        cards={cards}
        isLoading={isLoading}
        onCardRemoved={handleCardRemoved}
      />
    </div>
  );
}
