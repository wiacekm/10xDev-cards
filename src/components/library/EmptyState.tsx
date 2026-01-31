/**
 * EmptyState - Display when no flashcards are found
 *
 * Two variants:
 * - no-flashcards: User has no flashcards at all
 * - no-results: No flashcards match current filters
 */

import { FileQuestion, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EmptyStateProps } from "./types";

export function EmptyState({ variant, onClearFilters }: EmptyStateProps) {
  if (variant === "no-flashcards") {
    return (
      <div
        className="flex flex-col items-center justify-center py-16 text-center"
        data-testid="library-empty-state"
      >
        <div className="rounded-full bg-muted p-4 mb-4">
          <FileQuestion className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Twoja biblioteka jest pusta</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Nie masz jeszcze żadnych fiszek. Wygeneruj nowe fiszki z pomocą AI lub utwórz je ręcznie.
        </p>
        <Button asChild>
          <a href="/app/generate" data-testid="library-empty-state-cta">
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
            Generuj fiszki z AI
          </a>
        </Button>
      </div>
    );
  }

  // variant === 'no-results'
  return (
    <div
      className="flex flex-col items-center justify-center py-16 text-center"
      data-testid="library-empty-state"
    >
      <div className="rounded-full bg-muted p-4 mb-4">
        <Search className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-semibold mb-2">Brak wyników</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Nie znaleziono fiszek pasujących do wybranych filtrów. Spróbuj zmienić kryteria wyszukiwania.
      </p>
      {onClearFilters && (
        <Button variant="outline" onClick={onClearFilters} data-testid="library-empty-state-clear-filters">
          Wyczyść filtry
        </Button>
      )}
    </div>
  );
}
