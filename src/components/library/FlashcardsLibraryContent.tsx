/**
 * FlashcardsLibraryContent - Content component for the flashcards library view
 *
 * Contains all the main logic for filters, data fetching, selection, and rendering.
 * This is separated from the main component to allow QueryClientProvider to wrap it.
 */

import { useMemo, useState, useCallback } from "react";
import { toast } from "sonner";
import type { FlashcardsLibraryProps } from "./types";
import {
  useFlashcardFilters,
  useFlashcardsQuery,
  useAvailableTagsQuery,
  useAvailableDecksQuery,
  useDeleteFlashcard,
  useBulkDeleteFlashcards,
  useFlashcardSelection,
} from "./hooks";

// Sub-components
import { SearchBar } from "./SearchBar";
import { FiltersPanel } from "./FiltersPanel";
import { SortDropdown } from "./SortDropdown";
import { BatchOperationsBar } from "./BatchOperationsBar";
import { FlashcardsTable } from "./FlashcardsTable";
import { FlashcardsSkeleton } from "./FlashcardsSkeleton";
import { EmptyState } from "./EmptyState";
import { LibraryPagination } from "./LibraryPagination";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { AddToDeckDialog } from "./AddToDeckDialog";

/**
 * Content component for the flashcards library
 */
export function FlashcardsLibraryContent({ initialTags, initialDecks }: FlashcardsLibraryProps) {
  // URL filter state management
  const { filters, setFilters, clearFilters, hasActiveFilters } = useFlashcardFilters();

  // Data fetching with React Query
  const { data, isLoading, isFetching, error, refetch } = useFlashcardsQuery(filters);
  const { data: tags = [] } = useAvailableTagsQuery(initialTags);
  const { data: decks = [] } = useAvailableDecksQuery(initialDecks);

  // Extract flashcards and pagination from response
  const flashcards = data?.data ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.total_pages ?? 1;

  // Current page IDs for selection management
  const currentPageIds = useMemo(() => flashcards.map((f) => f.id), [flashcards]);

  // Selection state management
  const { selectedIds, isAllOnPageSelected, toggleSelection, selectAll, deselectAll, clearSelection, selectedCount } =
    useFlashcardSelection(filters, currentPageIds);

  // Mutation hooks
  const deleteFlashcard = useDeleteFlashcard();
  const bulkDeleteFlashcards = useBulkDeleteFlashcards();

  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [addToDeckDialogOpen, setAddToDeckDialogOpen] = useState(false);

  // Determine delete count for dialog
  const deleteCount = deleteTargetId ? 1 : selectedCount;
  const isDeleting = deleteFlashcard.isPending || bulkDeleteFlashcards.isPending;

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  /**
   * Handle search input change (debounced in SearchBar)
   */
  const handleSearchChange = useCallback(
    (value: string) => {
      setFilters({ q: value });
    },
    [setFilters]
  );

  /**
   * Handle filter changes
   */
  const handleFiltersChange = useCallback(
    (updates: Partial<typeof filters>) => {
      setFilters(updates);
    },
    [setFilters]
  );

  /**
   * Handle sort change
   */
  const handleSortChange = useCallback(
    (sort: typeof filters.sort) => {
      setFilters({ sort });
    },
    [setFilters]
  );

  /**
   * Handle page change
   */
  const handlePageChange = useCallback(
    (page: number) => {
      setFilters({ page });
      // Scroll to top
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [setFilters]
  );

  /**
   * Handle row click - navigate to detail
   */
  const handleRowClick = useCallback((id: string) => {
    window.location.href = `/app/library/${id}`;
  }, []);

  /**
   * Handle edit action - navigate to edit
   */
  const handleEdit = useCallback((id: string) => {
    window.location.href = `/app/library/${id}?edit=true`;
  }, []);

  /**
   * Handle single delete request
   */
  const handleDeleteRequest = useCallback((id: string) => {
    setDeleteTargetId(id);
    setDeleteDialogOpen(true);
  }, []);

  /**
   * Handle bulk delete request
   */
  const handleBulkDeleteRequest = useCallback(() => {
    setDeleteTargetId(null);
    setBulkDeleteDialogOpen(true);
  }, []);

  /**
   * Confirm delete operation
   */
  const handleDeleteConfirm = useCallback(async () => {
    try {
      if (deleteTargetId) {
        // Single delete
        await deleteFlashcard.mutateAsync(deleteTargetId);
        toast.success("Fiszka została usunięta");
      } else {
        // Bulk delete
        const ids = Array.from(selectedIds);
        const result = await bulkDeleteFlashcards.mutateAsync(ids);

        if (result.failed > 0) {
          toast.warning(`Usunięto ${result.succeeded} z ${result.total} fiszek`);
        } else {
          toast.success(`Usunięto ${result.succeeded} fiszek`);
        }
        clearSelection();
      }
    } catch {
      toast.error("Nie udało się usunąć fiszki");
    } finally {
      setDeleteDialogOpen(false);
      setBulkDeleteDialogOpen(false);
      setDeleteTargetId(null);
    }
  }, [deleteTargetId, deleteFlashcard, bulkDeleteFlashcards, selectedIds, clearSelection]);

  /**
   * Handle add to deck dialog
   */
  const handleAddToDeckRequest = useCallback(() => {
    setAddToDeckDialogOpen(true);
  }, []);

  /**
   * Confirm add to deck operation
   */
  const handleAddToDeckConfirm = useCallback(
    async (deckId: string) => {
      // TODO: Implement when deck API is available
      toast.info("Funkcja dodawania do talii będzie dostępna wkrótce");
      setAddToDeckDialogOpen(false);
    },
    [selectedIds]
  );

  /**
   * Handle select all toggle
   */
  const handleSelectAllToggle = useCallback(
    (selected: boolean) => {
      if (selected) {
        selectAll(currentPageIds);
      } else {
        deselectAll();
      }
    },
    [currentPageIds, selectAll, deselectAll]
  );

  /**
   * Handle individual selection toggle (memoized for table row performance)
   */
  const handleSelectionChange = useCallback(
    (id: string, selected: boolean) => {
      toggleSelection(id);
    },
    [toggleSelection]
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
        data-testid="library-page"
      >
        <p className="text-destructive mb-4">Wystąpił błąd podczas ładowania fiszek</p>
        <button
          onClick={() => refetch()}
          className="text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
        >
          Spróbuj ponownie
        </button>
      </div>
    );
  }

  // Filter manual decks for AddToDeckDialog (memoized)
  const manualDecks = useMemo(() => decks.filter((d) => d.type === "manual"), [decks]);

  return (
    <div className="flex flex-col gap-6" role="main" data-testid="library-page">
      {/* Header */}
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="library-heading">
          Moja Biblioteka
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground" data-testid="library-description">
          Przeglądaj, wyszukuj i zarządzaj swoimi fiszkami
        </p>
      </header>

      {/* Toolbar: Search + Filters + Sort */}
      <div className="flex flex-col gap-4">
        {/* Search and Sort row */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <SearchBar value={filters.q} onChange={handleSearchChange} isLoading={isFetching} />
          </div>
          <SortDropdown value={filters.sort} onChange={handleSortChange} />
        </div>

        {/* Filters panel */}
        <FiltersPanel
          filters={filters}
          onFiltersChange={handleFiltersChange}
          availableTags={tags}
          availableDecks={decks}
          onClearFilters={clearFilters}
        />
      </div>

      {/* Batch Operations Bar */}
      {selectedCount > 0 && (
        <BatchOperationsBar
          selectedCount={selectedCount}
          onBulkDelete={handleBulkDeleteRequest}
          onAddToDeck={handleAddToDeckRequest}
          onDeselectAll={deselectAll}
          isDeleting={isDeleting}
          isAddingToDeck={false}
        />
      )}

      {/* Content area */}
      <section aria-label="Lista fiszek" className="flex flex-col gap-4">
        {isLoading ? (
          <FlashcardsSkeleton />
        ) : flashcards.length === 0 ? (
          <EmptyState
            variant={hasActiveFilters ? "no-results" : "no-flashcards"}
            onClearFilters={hasActiveFilters ? clearFilters : undefined}
          />
        ) : (
          <>
            {/* Results count - screen reader announcement */}
            <div
              className="text-sm text-muted-foreground"
              aria-live="polite"
              aria-atomic="true"
              role="status"
              data-testid="library-results-count"
            >
              {pagination && (
                <>
                  Wyświetlono {flashcards.length} z {pagination.total} fiszek
                  {hasActiveFilters && " (filtrowane)"}
                </>
              )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <div className="min-w-full inline-block align-middle px-4 sm:px-0">
                <FlashcardsTable
                  flashcards={flashcards}
                  selectedIds={selectedIds}
                  onSelectionChange={handleSelectionChange}
                  onSelectAll={handleSelectAllToggle}
                  onRowClick={handleRowClick}
                  onEdit={handleEdit}
                  onDelete={handleDeleteRequest}
                  isAllSelected={isAllOnPageSelected}
                />
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Paginacja fiszek" className="flex justify-center mt-4">
                <LibraryPagination currentPage={filters.page} totalPages={totalPages} onPageChange={handlePageChange} />
              </nav>
            )}
          </>
        )}
      </section>

      {/* Dialogs */}
      <DeleteConfirmDialog
        open={deleteDialogOpen || bulkDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDialogOpen(false);
            setBulkDeleteDialogOpen(false);
            setDeleteTargetId(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
        count={deleteCount}
        isLoading={isDeleting}
      />

      <AddToDeckDialog
        open={addToDeckDialogOpen}
        onOpenChange={setAddToDeckDialogOpen}
        availableDecks={manualDecks}
        onConfirm={handleAddToDeckConfirm}
        isLoading={false}
        selectedCount={selectedCount}
      />
    </div>
  );
}
