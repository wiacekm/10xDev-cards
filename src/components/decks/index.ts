/**
 * Export all components, hooks, and types for the decks feature
 */

// Main view components
export { DecksList } from './DecksList';
export { DecksListContent } from './DecksListContent';

// Sub-components
export { DecksHeader } from './DecksHeader';
export { DecksGrid } from './DecksGrid';
export { DeckCard } from './DeckCard';
export { TypeBadge } from './TypeBadge';
export { TypeFilter } from './TypeFilter';
export { ArchivedToggle } from './ArchivedToggle';
export { FiltersBar } from './FiltersBar';
export { TagsSelector } from './TagsSelector';
export { LiveCountBadge } from './LiveCountBadge';
export { DecksSkeleton } from './DecksSkeleton';
export { EmptyState } from './EmptyState';

// Dialogs
export { CreateDeckDialog } from './CreateDeckDialog';
export { EditDeckDialog } from './EditDeckDialog';
export { DeleteConfirmDialog } from './DeleteConfirmDialog';

// Hooks
export {
  useDecksFilters,
  useDecksQuery,
  useAvailableTagsQuery,
  useDeckMutations,
  useDynamicDeckCount,
  useDebounce,
  decksQueryKeys,
  tagsQueryKeys,
} from './hooks';

// API functions
export {
  fetchDecks,
  fetchDeck,
  createDeck,
  updateDeck,
  deleteDeck,
  fetchTags,
  fetchDynamicDeckCount,
  ApiError,
} from './api';

// Types
export type {
  DecksFilterState,
  CreateDeckFormData,
  DynamicDeckCountState,
  TypeFilterOption,
  DeckTypeBadgeConfig,
  DecksListProps,
  DecksHeaderProps,
  FiltersBarProps,
  TypeFilterProps,
  ArchivedToggleProps,
  DecksGridProps,
  DeckCardProps,
  TypeBadgeProps,
  CreateDeckDialogProps,
  EditDeckDialogProps,
  DeckFormFieldsProps,
  TagsSelectorProps,
  LiveCountBadgeProps,
  DeleteConfirmDialogProps,
  EmptyStateProps,
  DecksSkeletonProps,
  UseDecksFiltersReturn,
  UseDecksQueryReturn,
  UseDeckMutationsReturn,
  UseDynamicDeckCountReturn,
  DeckListItemDTO,
  DeckDetailDTO,
  DecksListResponseDTO,
  TagDTO,
  DeckType,
  DeckFilter,
  CreateDeckCommand,
  UpdateDeckCommand,
  SuccessResponse,
} from './types';

// Constants
export {
  DEFAULT_DECKS_FILTERS,
  TYPE_FILTER_OPTIONS,
  DECK_TYPE_BADGE_CONFIG,
} from './types';
