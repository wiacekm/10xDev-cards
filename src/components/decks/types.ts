/**
 * Type definitions for the Decks List view
 * Includes ViewModels, filter state, and component props interfaces
 */

import type {
  DeckListItemDTO,
  DeckDetailDTO,
  DecksListResponseDTO,
  TagDTO,
  DeckType,
  DeckFilter,
  CreateDeckCommand,
  UpdateDeckCommand,
  SuccessResponse,
} from "../../types";

// ============================================================================
// VIEW STATE TYPES
// ============================================================================

/**
 * Filter state for decks list view
 */
export interface DecksFilterState {
  /** Filter by deck type */
  type: DeckType | "all";
  /** Include archived decks */
  include_archived: boolean;
}

/**
 * Default filter values
 */
export const DEFAULT_DECKS_FILTERS: DecksFilterState = {
  type: "all",
  include_archived: false,
};

/**
 * Form data for creating a deck
 */
export interface CreateDeckFormData {
  name: string;
  description: string;
  type: DeckType;
  filter?: DeckFilter;
}

/**
 * State for dynamic deck card count (live preview)
 */
export interface DynamicDeckCountState {
  tagIds: string[];
  count: number | null;
  isLoading: boolean;
  error: string | null;
}

// ============================================================================
// TYPE FILTER OPTIONS
// ============================================================================

export interface TypeFilterOption {
  value: DeckType | "all";
  label: string;
}

export const TYPE_FILTER_OPTIONS: TypeFilterOption[] = [
  { value: "all", label: "Wszystkie" },
  { value: "manual", label: "Ręczne" },
  { value: "dynamic", label: "Dynamiczne" },
];

// ============================================================================
// DECK TYPE BADGE CONFIGURATION
// ============================================================================

export interface DeckTypeBadgeConfig {
  label: string;
  variant: "default" | "secondary" | "outline";
  className: string;
}

export const DECK_TYPE_BADGE_CONFIG: Record<DeckType, DeckTypeBadgeConfig> = {
  manual: {
    label: "Ręczna",
    variant: "secondary",
    className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  },
  dynamic: {
    label: "Dynamiczna",
    variant: "secondary",
    className: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  },
};

// ============================================================================
// COMPONENT PROPS INTERFACES
// ============================================================================

/**
 * Props for DecksList main component
 */
export interface DecksListProps {
  /** Initial list of available tags (SSR) */
  initialTags?: TagDTO[];
}

/**
 * Props for DecksHeader component
 */
export interface DecksHeaderProps {
  /** Callback for create deck button click */
  onCreateClick: () => void;
  /** Current filter state */
  filters: DecksFilterState;
  /** Callback for filter changes */
  onFiltersChange: (filters: Partial<DecksFilterState>) => void;
  /** Total number of decks */
  totalCount?: number;
}

/**
 * Props for FiltersBar component
 */
export interface FiltersBarProps {
  /** Current filter state */
  filters: DecksFilterState;
  /** Callback for filter changes */
  onFiltersChange: (filters: Partial<DecksFilterState>) => void;
}

/**
 * Props for TypeFilter component
 */
export interface TypeFilterProps {
  /** Selected type value */
  value: DeckType | "all";
  /** Callback for type change */
  onChange: (type: DeckType | "all") => void;
}

/**
 * Props for ArchivedToggle component
 */
export interface ArchivedToggleProps {
  /** Whether archived decks are shown */
  checked: boolean;
  /** Callback for toggle change */
  onCheckedChange: (checked: boolean) => void;
}

/**
 * Props for DecksGrid component
 */
export interface DecksGridProps {
  /** List of decks to display */
  decks: DeckListItemDTO[];
  /** Callback for starting learning session */
  onStartLearning: (deckId: string) => void;
  /** Callback for editing a deck */
  onEdit: (deck: DeckListItemDTO) => void;
  /** Callback for deleting a deck */
  onDelete: (deckId: string, deckName: string) => void;
  /** Callback for viewing deck details */
  onViewDetails: (deckId: string) => void;
}

/**
 * Props for DeckCard component
 */
export interface DeckCardProps {
  /** Deck data */
  deck: DeckListItemDTO;
  /** Callback for starting learning session */
  onStartLearning: () => void;
  /** Callback for editing the deck */
  onEdit: () => void;
  /** Callback for deleting the deck */
  onDelete: () => void;
  /** Callback for viewing deck details */
  onViewDetails: () => void;
}

/**
 * Props for TypeBadge component
 */
export interface TypeBadgeProps {
  /** Deck type */
  type: DeckType;
}

/**
 * Props for CreateDeckDialog component
 */
export interface CreateDeckDialogProps {
  /** Whether dialog is open */
  open: boolean;
  /** Callback for dialog open state change */
  onOpenChange: (open: boolean) => void;
  /** Available tags for dynamic deck filters */
  availableTags: TagDTO[];
  /** Callback on successful creation */
  onSuccess: () => void;
}

/**
 * Props for EditDeckDialog component
 */
export interface EditDeckDialogProps {
  /** Whether dialog is open */
  open: boolean;
  /** Callback for dialog open state change */
  onOpenChange: (open: boolean) => void;
  /** Deck to edit (null if closed) */
  deck: DeckListItemDTO | null;
  /** Available tags for dynamic deck filters */
  availableTags: TagDTO[];
  /** Callback on successful update */
  onSuccess: () => void;
}

/**
 * Props for DeckFormFields component (shared between create/edit)
 */
export interface DeckFormFieldsProps {
  /** Available tags for dynamic deck filters */
  availableTags: TagDTO[];
  /** Whether type selection is disabled (for edit mode) */
  disableTypeChange?: boolean;
  /** Initial deck type (for edit mode) */
  initialType?: DeckType;
}

/**
 * Props for TagsSelector component
 */
export interface TagsSelectorProps {
  /** Available tags */
  availableTags: TagDTO[];
  /** Selected tag IDs */
  selectedTagIds: string[];
  /** Callback for selection change */
  onChange: (tagIds: string[]) => void;
  /** Error message to display */
  error?: string;
  /** Optional id for label association (a11y) */
  id?: string;
}

/**
 * Props for LiveCountBadge component
 */
export interface LiveCountBadgeProps {
  /** Count of matching cards */
  count: number | null;
  /** Whether count is loading */
  isLoading: boolean;
}

/**
 * Props for DeleteConfirmDialog component
 */
export interface DeleteConfirmDialogProps {
  /** Whether dialog is open */
  open: boolean;
  /** Callback for dialog open state change */
  onOpenChange: (open: boolean) => void;
  /** Name of deck to delete */
  deckName: string;
  /** Callback for delete confirmation */
  onConfirm: () => void;
  /** Whether delete is in progress */
  isLoading: boolean;
}

/**
 * Props for EmptyState component
 */
export interface EmptyStateProps {
  /** Empty state variant */
  variant: "no-decks" | "no-results";
  /** Callback for create deck button click */
  onCreateClick?: () => void;
}

/**
 * Props for DecksSkeleton component
 */
export interface DecksSkeletonProps {
  /** Number of skeleton cards to show */
  count?: number;
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

/**
 * Return type for useDecksFilters hook
 */
export interface UseDecksFiltersReturn {
  /** Current filter state */
  filters: DecksFilterState;
  /** Update filters */
  updateFilters: (updates: Partial<DecksFilterState>) => void;
  /** Reset filters to defaults */
  resetFilters: () => void;
  /** Whether any filters are active */
  hasActiveFilters: boolean;
}

/**
 * Return type for useDecksQuery hook
 */
export interface UseDecksQueryReturn {
  /** Decks data */
  data: DeckListItemDTO[] | undefined;
  /** Whether initial loading */
  isLoading: boolean;
  /** Whether fetching (including background refetch) */
  isFetching: boolean;
  /** Error object */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
}

/**
 * Return type for useDeckMutations hook
 */
export interface UseDeckMutationsReturn {
  /** Create deck mutation */
  createDeck: {
    mutate: (data: CreateDeckCommand) => void;
    mutateAsync: (data: CreateDeckCommand) => Promise<DeckDetailDTO>;
    isPending: boolean;
    error: Error | null;
  };
  /** Update deck mutation */
  updateDeck: {
    mutate: (params: { id: string; data: UpdateDeckCommand }) => void;
    mutateAsync: (params: { id: string; data: UpdateDeckCommand }) => Promise<DeckDetailDTO>;
    isPending: boolean;
    error: Error | null;
  };
  /** Delete deck mutation */
  deleteDeck: {
    mutate: (id: string) => void;
    mutateAsync: (id: string) => Promise<SuccessResponse>;
    isPending: boolean;
    error: Error | null;
  };
}

/**
 * Return type for useDynamicDeckCount hook
 */
export interface UseDynamicDeckCountReturn {
  /** Count of matching cards */
  count: number | null;
  /** Whether loading */
  isLoading: boolean;
  /** Error object */
  error: Error | null;
}

// ============================================================================
// RE-EXPORT TYPES FROM MAIN TYPES FILE
// ============================================================================

export type {
  DeckListItemDTO,
  DeckDetailDTO,
  DecksListResponseDTO,
  TagDTO,
  DeckType,
  DeckFilter,
  CreateDeckCommand,
  UpdateDeckCommand,
  SuccessResponse,
};
