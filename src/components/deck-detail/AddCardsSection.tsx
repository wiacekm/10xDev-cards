/**
 * AddCardsSection - Section for searching and adding cards to a manual deck
 *
 * Contains search input, results list with multi-select, and add button.
 */

import { Search, Plus, Loader2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AddCardsSectionProps } from "./types";
import { useAddCards } from "./hooks/useAddCards";
import { SearchResultItem } from "./SearchResultItem";

/**
 * Format selected count with proper Polish grammar
 */
function formatSelectedCount(count: number): string {
  if (count === 1) return "1 fiszkę";
  if (count >= 2 && count <= 4) return `${count} fiszki`;
  return `${count} fiszek`;
}

/**
 * Section for adding cards to a manual deck
 */
export function AddCardsSection({ deckId, currentCardIds, onCardsAdded }: AddCardsSectionProps) {
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    selectedIds,
    toggleSelection,
    clearSelection,
    addSelectedCards,
    isAdding,
  } = useAddCards(deckId, currentCardIds);

  const selectedCount = selectedIds.size;
  const hasResults = searchResults.length > 0;
  const hasQuery = searchQuery.length >= 2;
  const showNoResults = hasQuery && !isSearching && !hasResults;
  const allCardsInDeck = hasQuery && !isSearching && searchResults.length === 0 && currentCardIds.length > 0;

  /**
   * Handle add button click
   */
  const handleAddClick = async () => {
    await addSelectedCards();
    onCardsAdded(selectedCount);
  };

  /**
   * Handle Enter key in search input
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && selectedCount > 0 && !isAdding) {
      handleAddClick();
    }
  };

  /**
   * Clear search
   */
  const handleClearSearch = () => {
    setSearchQuery("");
    clearSelection();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Dodaj fiszki</CardTitle>
        <CardDescription>
          Wyszukaj fiszki w bibliotece i dodaj je do tej talii
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Szukaj fiszek do dodania..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-10 pr-10"
            aria-label="Szukaj fiszek"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Wyczyść wyszukiwanie"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Loading State */}
        {isSearching && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Wyszukiwanie...</span>
          </div>
        )}

        {/* Search Results */}
        {!isSearching && hasResults && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Znaleziono {searchResults.length}{" "}
                {searchResults.length === 1 ? "fiszkę" : searchResults.length >= 2 && searchResults.length <= 4 ? "fiszki" : "fiszek"}
              </span>
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-primary hover:underline"
                >
                  Odznacz wszystkie
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
              {searchResults.map((flashcard) => (
                <SearchResultItem
                  key={flashcard.id}
                  flashcard={flashcard}
                  isSelected={selectedIds.has(flashcard.id)}
                  onToggleSelect={() => toggleSelection(flashcard.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* No Results State */}
        {showNoResults && !allCardsInDeck && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Nie znaleziono fiszek pasujących do zapytania.</p>
          </div>
        )}

        {/* All Cards Already in Deck */}
        {allCardsInDeck && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Wszystkie pasujące fiszki są już w tej talii.</p>
          </div>
        )}

        {/* Hint when no query */}
        {!hasQuery && !isSearching && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Wpisz co najmniej 2 znaki, aby wyszukać fiszki</p>
          </div>
        )}

        {/* Add Button */}
        {selectedCount > 0 && (
          <div className="flex justify-end pt-2 border-t">
            <Button onClick={handleAddClick} disabled={isAdding}>
              {isAdding ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Dodawanie...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Dodaj {formatSelectedCount(selectedCount)}
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
