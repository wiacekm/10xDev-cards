/**
 * Export all components, hooks, and types for the flashcards library feature
 */

// Main view component
export { FlashcardsLibrary } from './FlashcardsLibrary';
export { FlashcardsLibraryContent } from './FlashcardsLibraryContent';

// Sub-components
export { SearchBar } from './SearchBar';
export { FiltersPanel } from './FiltersPanel';
export { TagsFilter } from './TagsFilter';
export { DeckFilter } from './DeckFilter';
export { StateFilter } from './StateFilter';
export { ArchivedToggle } from './ArchivedToggle';
export { SortDropdown } from './SortDropdown';
export { BatchOperationsBar } from './BatchOperationsBar';
export { FlashcardsTable } from './FlashcardsTable';
export { FlashcardTableRow } from './FlashcardTableRow';
export { FlashcardsSkeleton } from './FlashcardsSkeleton';
export { EmptyState } from './EmptyState';
export { LibraryPagination } from './LibraryPagination';
export { DeleteConfirmDialog } from './DeleteConfirmDialog';
export { AddToDeckDialog } from './AddToDeckDialog';

// Hooks
export {
  useFlashcardFilters,
  useFlashcardsQuery,
  useAvailableTagsQuery,
  useAvailableDecksQuery,
  useDeleteFlashcard,
  useBulkDeleteFlashcards,
  useFlashcardSelection,
  flashcardsQueryKeys,
  tagsQueryKeys,
  decksQueryKeys,
} from './hooks';

// Types
export type {
  FlashcardsFilterState,
  SelectionState,
  SortOption,
  StateFilterOption,
  FlashcardsLibraryProps,
  SearchBarProps,
  FiltersPanelProps,
  TagsFilterProps,
  DeckFilterProps,
  StateFilterProps,
  ArchivedToggleProps,
  SortDropdownProps,
  BatchOperationsBarProps,
  FlashcardsTableProps,
  FlashcardTableRowProps,
  EmptyStateProps,
  DeleteConfirmDialogProps,
  AddToDeckDialogProps,
  LibraryPaginationProps,
  UseFlashcardFiltersReturn,
  UseFlashcardsQueryReturn,
  UseFlashcardSelectionReturn,
  UseBulkOperationsReturn,
} from './types';

// Constants
export {
  DEFAULT_FILTERS,
  ITEMS_PER_PAGE,
  MAX_SEARCH_LENGTH,
  SEARCH_DEBOUNCE_MS,
  SORT_OPTIONS,
  STATE_OPTIONS,
  STATE_BADGE_CONFIG,
} from './types';
