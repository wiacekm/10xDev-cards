/**
 * Type definitions for the Flashcards Library view
 * Includes ViewModels, filter state, and component props interfaces
 */

import type {
  FlashcardListItemDTO,
  TagDTO,
  DeckListItemDTO,
  PaginatedResponse,
  CardState,
} from '../../types';

// ============================================================================
// VIEW STATE TYPES
// ============================================================================

/**
 * Sort options for flashcards list
 */
export type SortOption =
  | 'created_at:desc' // Utworzone (najnowsze)
  | 'created_at:asc' // Utworzone (najstarsze)
  | 'updated_at:desc' // Zaktualizowane (najnowsze)
  | 'due:asc'; // Termin (najbliższe)

/**
 * State filter options (including 'all')
 */
export type StateFilterOption = CardState | 'all';

/**
 * Filter state synchronized with URL
 */
export interface FlashcardsFilterState {
  /** Search query */
  q: string;
  /** Selected tag IDs */
  tags: string[];
  /** Selected deck ID */
  deck_id: string | null;
  /** FSRS state filter */
  state: StateFilterOption;
  /** Show archived flashcards */
  archived: boolean;
  /** Sort field and direction */
  sort: SortOption;
  /** Current page */
  page: number;
}

/**
 * Selection state for flashcards
 */
export interface SelectionState {
  /** Set of selected flashcard IDs */
  selectedIds: Set<string>;
  /** Whether all items on current page are selected */
  isAllOnPageSelected: boolean;
}

/**
 * Default filter values
 */
export const DEFAULT_FILTERS: FlashcardsFilterState = {
  q: '',
  tags: [],
  deck_id: null,
  state: 'all',
  archived: false,
  sort: 'created_at:desc',
  page: 1,
};

/**
 * Items per page constant
 */
export const ITEMS_PER_PAGE = 20;

/**
 * Maximum search query length
 */
export const MAX_SEARCH_LENGTH = 500;

/**
 * Debounce delay for search input (ms)
 */
export const SEARCH_DEBOUNCE_MS = 500;

// ============================================================================
// SORT OPTIONS CONFIGURATION
// ============================================================================

export interface SortOptionConfig {
  value: SortOption;
  label: string;
}

export const SORT_OPTIONS: SortOptionConfig[] = [
  { value: 'created_at:desc', label: 'Utworzone (najnowsze)' },
  { value: 'created_at:asc', label: 'Utworzone (najstarsze)' },
  { value: 'updated_at:desc', label: 'Zaktualizowane (najnowsze)' },
  { value: 'due:asc', label: 'Termin przeglądu (najbliższe)' },
];

// ============================================================================
// STATE FILTER OPTIONS CONFIGURATION
// ============================================================================

export interface StateOptionConfig {
  value: StateFilterOption;
  label: string;
}

export const STATE_OPTIONS: StateOptionConfig[] = [
  { value: 'all', label: 'Wszystkie stany' },
  { value: 'new', label: 'Nowe' },
  { value: 'learning', label: 'W nauce' },
  { value: 'review', label: 'Do powtórki' },
  { value: 'relearning', label: 'Powtórna nauka' },
];

// ============================================================================
// STATE BADGE CONFIGURATION
// ============================================================================

export interface StateBadgeConfig {
  label: string;
  variant: 'default' | 'secondary' | 'outline' | 'destructive';
  className: string;
}

export const STATE_BADGE_CONFIG: Record<CardState, StateBadgeConfig> = {
  new: {
    label: 'Nowa',
    variant: 'default',
    className: 'bg-blue-500 hover:bg-blue-600',
  },
  learning: {
    label: 'W nauce',
    variant: 'default',
    className: 'bg-yellow-500 hover:bg-yellow-600',
  },
  review: {
    label: 'Do powtórki',
    variant: 'default',
    className: 'bg-green-500 hover:bg-green-600',
  },
  relearning: {
    label: 'Powtórna nauka',
    variant: 'default',
    className: 'bg-orange-500 hover:bg-orange-600',
  },
};

// ============================================================================
// API QUERY PARAMETERS TYPE
// ============================================================================

/**
 * Query parameters for GET /api/flashcards
 */
export interface FlashcardsQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  tags?: string;
  deck_id?: string;
  state?: CardState;
  archived?: 'true' | 'false';
  sort?: string;
}

// ============================================================================
// COMPONENT PROPS INTERFACES
// ============================================================================

/**
 * Props for FlashcardsLibrary main component
 */
export interface FlashcardsLibraryProps {
  /** Initial list of available tags (SSR) */
  initialTags?: TagDTO[];
  /** Initial list of available decks (SSR) */
  initialDecks?: DeckListItemDTO[];
}

/**
 * Props for SearchBar component
 */
export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  isLoading: boolean;
  placeholder?: string;
}

/**
 * Props for FiltersPanel component
 */
export interface FiltersPanelProps {
  filters: FlashcardsFilterState;
  onFiltersChange: (filters: Partial<FlashcardsFilterState>) => void;
  availableTags: TagDTO[];
  availableDecks: DeckListItemDTO[];
  onClearFilters: () => void;
}

/**
 * Props for TagsFilter component
 */
export interface TagsFilterProps {
  availableTags: TagDTO[];
  selectedTagIds: string[];
  onChange: (tagIds: string[]) => void;
}

/**
 * Props for DeckFilter component
 */
export interface DeckFilterProps {
  availableDecks: DeckListItemDTO[];
  selectedDeckId: string | null;
  onChange: (deckId: string | null) => void;
}

/**
 * Props for StateFilter component
 */
export interface StateFilterProps {
  value: StateFilterOption;
  onChange: (state: StateFilterOption) => void;
}

/**
 * Props for ArchivedToggle component
 */
export interface ArchivedToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/**
 * Props for SortDropdown component
 */
export interface SortDropdownProps {
  value: SortOption;
  onChange: (sort: SortOption) => void;
}

/**
 * Props for BatchOperationsBar component
 */
export interface BatchOperationsBarProps {
  selectedCount: number;
  onBulkDelete: () => void;
  onAddToDeck: () => void;
  onDeselectAll: () => void;
  isDeleting: boolean;
  isAddingToDeck: boolean;
}

/**
 * Props for FlashcardsTable component
 */
export interface FlashcardsTableProps {
  flashcards: FlashcardListItemDTO[];
  selectedIds: Set<string>;
  onSelectionChange: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onRowClick: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  isAllSelected: boolean;
}

/**
 * Props for FlashcardTableRow component
 */
export interface FlashcardTableRowProps {
  flashcard: FlashcardListItemDTO;
  isSelected: boolean;
  onSelectionChange: (selected: boolean) => void;
  onRowClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Props for EmptyState component
 */
export interface EmptyStateProps {
  variant: 'no-flashcards' | 'no-results';
  onClearFilters?: () => void;
}

/**
 * Props for DeleteConfirmDialog component
 */
export interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  count: number;
  isLoading: boolean;
}

/**
 * Props for AddToDeckDialog component
 */
export interface AddToDeckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableDecks: DeckListItemDTO[];
  onConfirm: (deckId: string) => void;
  isLoading: boolean;
  selectedCount: number;
}

/**
 * Props for LibraryPagination component
 */
export interface LibraryPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

/**
 * Return type for useFlashcardFilters hook
 */
export interface UseFlashcardFiltersReturn {
  filters: FlashcardsFilterState;
  setFilters: (updates: Partial<FlashcardsFilterState>) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
}

/**
 * Return type for useFlashcardsQuery hook
 */
export interface UseFlashcardsQueryReturn {
  data: PaginatedResponse<FlashcardListItemDTO> | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Return type for useFlashcardSelection hook
 */
export interface UseFlashcardSelectionReturn {
  selectedIds: Set<string>;
  isAllOnPageSelected: boolean;
  toggleSelection: (id: string) => void;
  selectAll: (ids: string[]) => void;
  deselectAll: () => void;
  clearSelection: () => void;
  selectedCount: number;
}

/**
 * Return type for useBulkOperations hook
 */
export interface UseBulkOperationsReturn {
  deleteFlashcards: (ids: string[]) => Promise<void>;
  isDeleting: boolean;
  deleteError: Error | null;
}
