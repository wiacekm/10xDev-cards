/**
 * DeckDetailContent - Content component for deck detail view
 *
 * This component handles the actual rendering and state management
 * for the deck detail view. It's wrapped by DeckDetail which provides
 * the QueryClientProvider.
 */

import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DeckDetailProps } from "./types";
import { useDeckDetail } from "./hooks/useDeckDetail";
import { useAvailableTagsQuery } from "@/components/decks/hooks/useDecksQuery";
import { DeckDetailHeader } from "./DeckDetailHeader";
import { DeckStatsCards } from "./DeckStatsCards";
import { StartLearningButton } from "./StartLearningButton";
import { ManualDeckContent } from "./ManualDeckContent";
import { DynamicDeckContent } from "./DynamicDeckContent";
import { EditDeckDialog } from "./EditDeckDialog";

/**
 * Deck detail content with state management
 */
export function DeckDetailContent({ deckId, initialTags }: DeckDetailProps) {
  // Fetch deck data
  const { deck, isLoading, error, refetch } = useDeckDetail(deckId);

  // Fetch available tags for dynamic deck filters
  const { data: availableTags } = useAvailableTagsQuery(initialTags);

  // Dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // Callback for refreshing data after card mutations
  const handleCardsUpdated = () => {
    refetch();
  };

  // Callback for refreshing data after filter changes
  const handleFiltersSaved = () => {
    refetch();
  };

  // Callback for edit dialog success
  const handleEditSuccess = () => {
    refetch();
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Ładowanie talii...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Błąd</AlertTitle>
        <AlertDescription className="flex flex-col gap-4">
          <p>{error.message || "Nie udało się załadować talii."}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Spróbuj ponownie
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href="/app/decks">Wróć do listy talii</a>
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Not found state
  if (!deck) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Nie znaleziono</AlertTitle>
        <AlertDescription className="flex flex-col gap-4">
          <p>Talia o podanym identyfikatorze nie istnieje lub nie masz do niej dostępu.</p>
          <Button variant="outline" size="sm" asChild>
            <a href="/app/decks">Wróć do listy talii</a>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header with breadcrumb, title, and type badge */}
      <DeckDetailHeader
        deck={deck}
        onEditClick={() => setIsEditDialogOpen(true)}
      />

      {/* Statistics cards */}
      <DeckStatsCards
        totalCards={deck.card_count}
        dueCards={deck.due_count}
      />

      {/* Start learning button */}
      <StartLearningButton
        deckId={deck.id}
        dueCount={deck.due_count}
      />

      {/* Content based on deck type */}
      {deck.type === "manual" ? (
        <ManualDeckContent
          deckId={deck.id}
          onCardsUpdated={handleCardsUpdated}
        />
      ) : (
        <DynamicDeckContent
          deckId={deck.id}
          currentFilter={deck.filter}
          availableTags={availableTags}
          onFiltersSaved={handleFiltersSaved}
        />
      )}

      {/* Edit deck dialog */}
      <EditDeckDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        deck={deck}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
}
