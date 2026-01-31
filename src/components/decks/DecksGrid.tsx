/**
 * DecksGrid - Grid layout for deck cards
 */

import { DeckCard } from "./DeckCard";
import type { DecksGridProps } from "./types";

/**
 * Responsive grid layout for deck cards
 */
export function DecksGrid({ decks, onStartLearning, onEdit, onDelete, onViewDetails }: DecksGridProps) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      role="list"
      aria-label="Lista talii"
      data-testid="decks-grid"
    >
      {decks.map((deck) => (
        <div key={deck.id} role="listitem">
          <DeckCard
            deck={deck}
            onStartLearning={() => onStartLearning(deck.id)}
            onEdit={() => onEdit(deck)}
            onDelete={() => onDelete(deck.id, deck.name)}
            onViewDetails={() => onViewDetails(deck.id)}
          />
        </div>
      ))}
    </div>
  );
}
