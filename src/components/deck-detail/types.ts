/**
 * Type definitions for the Deck Detail view
 * Includes ViewModels, component props, and hook return types
 */

import type {
  DeckDetailDTO,
  DeckType,
  DeckFilter,
  FlashcardListItemDTO,
  TagDTO,
  TagReference,
  UpdateDeckCommand,
  AddCardsToDeckCommand,
  AddCardsToDeckResponseDTO,
  RemoveCardFromDeckResponseDTO,
  PaginatedResponse,
} from "../../types";

// ============================================================================
// VIEW STATE TYPES
// ============================================================================

/**
 * State for card selection when adding cards to manual deck
 */
export interface AddCardsSelectionState {
  searchQuery: string;
  selectedIds: Set<string>;
}

/**
 * State for the Deck Detail view
 */
export interface DeckDetailViewState {
  isEditDialogOpen: boolean;
  removeConfirmCard: FlashcardListItemDTO | null;
}

/**
 * Props for the Astro page
 */
export interface DeckDetailPageProps {
  deckId: string;
}

/**
 * State for searching flashcards
 */
export interface SearchFlashcardsState {
  query: string;
  results: FlashcardListItemDTO[];
  isSearching: boolean;
  error: Error | null;
}

/**
 * State for dynamic deck filters editor
 */
export interface FiltersEditorState {
  selectedTagIds: string[];
  isDirty: boolean;
  matchCount: number | null;
  isCountLoading: boolean;
}

// ============================================================================
// COMPONENT PROPS INTERFACES
// ============================================================================

/**
 * Props for DeckDetail main component
 */
export interface DeckDetailProps {
  deckId: string;
  initialTags?: TagDTO[];
}

/**
 * Props for DeckDetailHeader component
 */
export interface DeckDetailHeaderProps {
  deck: DeckDetailDTO;
  onEditClick: () => void;
}

/**
 * Props for DeckStatsCards component
 */
export interface DeckStatsCardsProps {
  totalCards: number;
  dueCards: number;
}

/**
 * Props for StartLearningButton component
 */
export interface StartLearningButtonProps {
  deckId: string;
  dueCount: number;
  disabled?: boolean;
}

/**
 * Props for ManualDeckContent component
 */
export interface ManualDeckContentProps {
  deckId: string;
  onCardsUpdated: () => void;
}

/**
 * Props for AddCardsSection component
 */
export interface AddCardsSectionProps {
  deckId: string;
  currentCardIds: string[];
  onCardsAdded: (count: number) => void;
}

/**
 * Props for SearchResultItem component
 */
export interface SearchResultItemProps {
  flashcard: FlashcardListItemDTO;
  isSelected: boolean;
  onToggleSelect: () => void;
}

/**
 * Props for CurrentCardsSection component
 */
export interface CurrentCardsSectionProps {
  deckId: string;
  cards: FlashcardListItemDTO[];
  isLoading: boolean;
  onCardRemoved: () => void;
}

/**
 * Props for CurrentCardsTable component
 */
export interface CurrentCardsTableProps {
  cards: FlashcardListItemDTO[];
  onRowClick: (cardId: string) => void;
  onRemoveClick: (cardId: string) => void;
  removingCardId: string | null;
}

/**
 * Props for CurrentCardRow component
 */
export interface CurrentCardRowProps {
  card: FlashcardListItemDTO;
  onRowClick: () => void;
  onRemoveClick: () => void;
  isRemoving: boolean;
}

/**
 * Props for RemoveCardConfirmDialog component
 */
export interface RemoveCardConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading: boolean;
  cardFront: string;
}

/**
 * Props for DynamicDeckContent component
 */
export interface DynamicDeckContentProps {
  deckId: string;
  currentFilter?: DeckFilter;
  availableTags: TagDTO[];
  onFiltersSaved: () => void;
}

/**
 * Props for FiltersEditorSection component
 */
export interface FiltersEditorSectionProps {
  availableTags: TagDTO[];
  selectedTagIds: string[];
  onTagsChange: (tagIds: string[]) => void;
  matchCount: number | null;
  isCountLoading: boolean;
}

/**
 * Props for EditDeckDialog component (deck detail version)
 */
export interface EditDeckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deck: DeckDetailDTO;
  onSuccess: () => void;
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

/**
 * Return type for useDeckDetail hook
 */
export interface UseDeckDetailReturn {
  deck: DeckDetailDTO | undefined;
  cards: FlashcardListItemDTO[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Return type for useAddCards hook
 */
export interface UseAddCardsReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: FlashcardListItemDTO[];
  isSearching: boolean;
  selectedIds: Set<string>;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  addSelectedCards: () => Promise<void>;
  isAdding: boolean;
}

/**
 * Return type for useRemoveCard hook
 */
export interface UseRemoveCardReturn {
  removeCard: (cardId: string) => Promise<void>;
  isRemoving: boolean;
  removingCardId: string | null;
}

/**
 * Return type for useUpdateDeck hook
 */
export interface UseUpdateDeckReturn {
  updateDeck: (data: UpdateDeckCommand) => Promise<void>;
  isUpdating: boolean;
}

// ============================================================================
// RE-EXPORT TYPES FROM MAIN TYPES FILE
// ============================================================================

export type {
  DeckDetailDTO,
  DeckType,
  DeckFilter,
  FlashcardListItemDTO,
  TagDTO,
  TagReference,
  UpdateDeckCommand,
  AddCardsToDeckCommand,
  AddCardsToDeckResponseDTO,
  RemoveCardFromDeckResponseDTO,
  PaginatedResponse,
};
