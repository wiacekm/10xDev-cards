/**
 * DecksListContent - Content component for the decks list view
 *
 * Contains all the main logic for filters, data fetching, and rendering.
 * This is separated from the main component to allow QueryClientProvider to wrap it.
 */

import { useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import type { DecksListProps, DeckListItemDTO } from './types';
import {
  useDecksFilters,
  useDecksQuery,
  useAvailableTagsQuery,
  useDeckMutations,
} from './hooks';

// Sub-components
import { DecksHeader } from './DecksHeader';
import { DecksGrid } from './DecksGrid';
import { DecksSkeleton } from './DecksSkeleton';
import { EmptyState } from './EmptyState';
import { CreateDeckDialog } from './CreateDeckDialog';
import { EditDeckDialog } from './EditDeckDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';

/**
 * Content component for the decks list
 */
export function DecksListContent({ initialTags }: DecksListProps) {
  // Filter state management
  const { filters, updateFilters, hasActiveFilters } = useDecksFilters();

  // Data fetching with React Query
  const { data: decks, isLoading, isFetching, error, refetch } = useDecksQuery(filters);
  const { data: tags = [] } = useAvailableTagsQuery(initialTags);

  // Mutation hooks
  const { deleteDeck } = useDeckMutations();

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deckToEdit, setDeckToEdit] = useState<DeckListItemDTO | null>(null);
  const [deckToDelete, setDeckToDelete] = useState<{ id: string; name: string } | null>(null);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  /**
   * Handle create deck button click
   */
  const handleCreateClick = useCallback(() => {
    setCreateDialogOpen(true);
  }, []);

  /**
   * Handle successful deck creation
   */
  const handleCreateSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  /**
   * Handle edit deck action
   */
  const handleEdit = useCallback((deck: DeckListItemDTO) => {
    setDeckToEdit(deck);
    setEditDialogOpen(true);
  }, []);

  /**
   * Handle successful deck update
   */
  const handleEditSuccess = useCallback(() => {
    refetch();
    setDeckToEdit(null);
  }, [refetch]);

  /**
   * Handle delete deck action
   */
  const handleDeleteRequest = useCallback((deckId: string, deckName: string) => {
    setDeckToDelete({ id: deckId, name: deckName });
    setDeleteDialogOpen(true);
  }, []);

  /**
   * Confirm delete operation
   */
  const handleDeleteConfirm = useCallback(async () => {
    if (!deckToDelete) return;

    try {
      await deleteDeck.mutateAsync(deckToDelete.id);
      toast.success('Talia została usunięta');
      setDeleteDialogOpen(false);
      setDeckToDelete(null);
    } catch {
      toast.error('Nie udało się usunąć talii');
    }
  }, [deckToDelete, deleteDeck]);

  /**
   * Handle start learning action
   */
  const handleStartLearning = useCallback((deckId: string) => {
    // Navigate to session creation or directly start a session
    // For now, navigate to deck details where user can start session
    window.location.href = `/app/decks/${deckId}`;
  }, []);

  /**
   * Handle view deck details action
   */
  const handleViewDetails = useCallback((deckId: string) => {
    window.location.href = `/app/decks/${deckId}`;
  }, []);

  /**
   * Handle filter changes
   */
  const handleFiltersChange = useCallback(
    (updates: Partial<typeof filters>) => {
      updateFilters(updates);
    },
    [updateFilters]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  // Error state
  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center py-16"
        role="alert"
        aria-live="assertive"
      >
        <p className="text-destructive mb-4">Wystąpił błąd podczas ładowania talii</p>
        <button
          onClick={() => refetch()}
          className="text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
        >
          Spróbuj ponownie
        </button>
      </div>
    );
  }

  // Determine empty state variant
  const showEmptyState = !isLoading && (!decks || decks.length === 0);
  const emptyVariant = hasActiveFilters ? 'no-results' : 'no-decks';

  return (
    <div className="flex flex-col gap-6" role="main">
      {/* Header with title, filters and create button */}
      <DecksHeader
        onCreateClick={handleCreateClick}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        totalCount={decks?.length}
      />

      {/* Content area */}
      <section aria-label="Lista talii" className="flex flex-col gap-4">
        {isLoading ? (
          <DecksSkeleton count={6} />
        ) : showEmptyState ? (
          <EmptyState variant={emptyVariant} onCreateClick={handleCreateClick} />
        ) : (
          <>
            {/* Results count - screen reader announcement */}
            <div
              className="sr-only"
              aria-live="polite"
              aria-atomic="true"
              role="status"
            >
              Wyświetlono {decks?.length || 0} talii
              {hasActiveFilters && ' (filtrowane)'}
            </div>

            {/* Decks Grid */}
            <DecksGrid
              decks={decks || []}
              onStartLearning={handleStartLearning}
              onEdit={handleEdit}
              onDelete={handleDeleteRequest}
              onViewDetails={handleViewDetails}
            />
          </>
        )}
      </section>

      {/* Dialogs */}
      <CreateDeckDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        availableTags={tags}
        onSuccess={handleCreateSuccess}
      />

      <EditDeckDialog
        open={editDialogOpen}
        onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) setDeckToEdit(null);
        }}
        deck={deckToEdit}
        availableTags={tags}
        onSuccess={handleEditSuccess}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setDeckToDelete(null);
        }}
        deckName={deckToDelete?.name || ''}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteDeck.isPending}
      />
    </div>
  );
}
