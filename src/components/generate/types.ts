/**
 * Type definitions for the Generate Flashcards view
 * Includes ViewModels and component props interfaces
 */

import type {
  GeneratedCardDTO,
  RemainingQuotaDTO,
  TagDTO,
  TagReference,
  UserLimitsDTO,
} from '../../types';

// ============================================================================
// VIEW STATE TYPES
// ============================================================================

/**
 * State of the entire generation view
 */
export type GenerationViewState =
  | 'idle' // Form ready for use
  | 'generating' // AI generation in progress
  | 'reviewing' // Preview and edit generated cards
  | 'saving'; // Saving selected cards

/**
 * Generation form data state
 */
export interface GenerationFormData {
  inputText: string;
  language: string;
  count: number;
  selectedTagIds: string[];
}

/**
 * Extended card type with editing capabilities
 */
export interface EditableGeneratedCard extends GeneratedCardDTO {
  /** Unique index in batch */
  index: number;
  /** Whether the card is selected for saving */
  isSelected: boolean;
  /** Edited front (may differ from original) */
  editedFront: string;
  /** Edited back (may differ from original) */
  editedBack: string;
  /** Edited tags (may differ from suggested_tags) */
  editedTags: TagReference[];
  /** Whether the card was edited */
  isDirty: boolean;
  /** Validation errors */
  validationErrors: {
    front?: string;
    back?: string;
  };
}

/**
 * Result of generation operation
 */
export interface GenerationResult {
  batchId: string;
  cards: EditableGeneratedCard[];
  tokensUsed: number;
  remainingQuota: RemainingQuotaDTO;
}

// ============================================================================
// LANGUAGE OPTIONS
// ============================================================================

/**
 * Supported generation languages
 */
export type SupportedLanguage = 'en' | 'pl' | 'de' | 'es' | 'fr';

export interface LanguageOption {
  value: SupportedLanguage;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { value: 'en', label: 'English' },
  { value: 'pl', label: 'Polski' },
  { value: 'de', label: 'Deutsch' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
];

// ============================================================================
// ERROR STATE TYPES
// ============================================================================

export interface ErrorState {
  type: 'network' | 'validation' | 'server' | 'rate_limit';
  message: string;
  details?: Record<string, string>;
  retryable: boolean;
  resetAt?: string; // For rate_limit
}

// ============================================================================
// COMPONENT PROPS INTERFACES
// ============================================================================

/**
 * Props for LimitsWidget component
 */
export interface LimitsWidgetProps {
  limits: UserLimitsDTO | null;
  isLoading: boolean;
  onRefresh: () => void;
}

/**
 * Props for GenerationForm component
 */
export interface GenerationFormProps {
  onSubmit: (data: GenerationFormData) => Promise<void>;
  isGenerating: boolean;
  isDisabled: boolean;
  availableTags: TagDTO[];
  estimatedTokens?: number;
}

/**
 * Props for LoadingOverlay component
 */
export interface LoadingOverlayProps {
  message?: string;
}

/**
 * Props for GeneratedCardsReview component
 */
export interface GeneratedCardsReviewProps {
  batchId: string;
  cards: EditableGeneratedCard[];
  onCardsChange: (cards: EditableGeneratedCard[]) => void;
  onSave: (selectedCards: EditableGeneratedCard[]) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
  availableTags: TagDTO[];
}

/**
 * Props for BatchActionBar component
 */
export interface BatchActionBarProps {
  totalCount: number;
  selectedCount: number;
  allSelected: boolean;
  onSelectAllChange: (checked: boolean) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
}

/**
 * Props for FlashcardPreviewItem component
 */
export interface FlashcardPreviewItemProps {
  card: EditableGeneratedCard;
  index: number;
  isSelected: boolean;
  onSelectionChange: (index: number, selected: boolean) => void;
  onCardChange: (index: number, card: EditableGeneratedCard) => void;
  availableTags: TagDTO[];
}

/**
 * Props for TagSelector component
 */
export interface TagSelectorProps {
  selectedTags: TagReference[];
  availableTags: TagDTO[];
  onTagsChange: (tags: TagReference[]) => void;
  disabled?: boolean;
}

/**
 * Props for CountdownTimer component
 */
export interface CountdownTimerProps {
  resetAt: string; // ISO date string
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

/**
 * Return type for useGenerateFlashcards hook
 */
export interface UseGenerateFlashcardsReturn {
  // View state
  viewState: GenerationViewState;

  // Form data
  formData: GenerationFormData;
  setFormData: (data: Partial<GenerationFormData>) => void;

  // Generated cards
  batchId: string | null;
  cards: EditableGeneratedCard[];
  updateCard: (index: number, updates: Partial<EditableGeneratedCard>) => void;
  toggleCardSelection: (index: number) => void;
  selectAllCards: (selected: boolean) => void;

  // Computed
  selectedCards: EditableGeneratedCard[];
  selectedCount: number;
  hasValidationErrors: boolean;

  // Actions
  generate: (formData?: GenerationFormData) => Promise<void>;
  saveSelected: () => Promise<void>;
  cancel: () => void;
  reset: () => void;

  // Operation state
  isGenerating: boolean;
  isSaving: boolean;
  error: string | null;
}

/**
 * Return type for useUserLimits hook
 */
export interface UseUserLimitsReturn {
  limits: UserLimitsDTO | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isWithinLimits: boolean;
}

/**
 * Return type for useAvailableTags hook
 */
export interface UseAvailableTagsReturn {
  tags: TagDTO[];
  isLoading: boolean;
  error: string | null;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const FORM_CONSTRAINTS = {
  INPUT_TEXT_MIN_LENGTH: 100,
  INPUT_TEXT_MAX_LENGTH: 50000,
  COUNT_MIN: 1,
  COUNT_MAX: 20,
  COUNT_DEFAULT: 5,
  LANGUAGE_DEFAULT: 'en' as SupportedLanguage,
} as const;

export const LIMITS_REFRESH_INTERVAL = 60000; // 1 minute
