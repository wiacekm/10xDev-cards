/**
 * Types and configuration for Flashcard Detail View
 */

import type { CardState } from '@/types';

/**
 * Stan formularza edycji fiszki
 */
export interface FlashcardFormState {
  front: string;
  back: string;
  tag_ids: string[];
  deck_ids: string[];
}

/**
 * Stan walidacji pól formularza
 */
export interface FlashcardFormErrors {
  front?: string;
  back?: string;
  tag_ids?: string;
  deck_ids?: string;
}

/**
 * ViewModel dla widoku szczegółów fiszki
 */
export interface FlashcardDetailViewModel {
  formState: FlashcardFormState;
  originalState: FlashcardFormState | null;
  errors: FlashcardFormErrors;
  isDirty: boolean;
  isEditing: boolean;
  canRollback: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  isRollingBack: boolean;
}

/**
 * Tryb edytora Markdown
 */
export type MarkdownEditorMode = 'edit' | 'preview';

/**
 * Props głównego komponentu
 */
export interface FlashcardDetailProps {
  flashcardId: string;
}

/**
 * Props dla FlashcardDetailContent
 */
export interface FlashcardDetailContentProps {
  flashcardId: string;
}

/**
 * Props dla Breadcrumbs
 */
export interface BreadcrumbsProps {
  flashcardFront: string;
}

/**
 * Props dla MarkdownEditor
 */
export interface MarkdownEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  ariaLabel: string;
  maxLength?: number;
}

/**
 * Props dla TagSelector
 */
export interface TagSelectorProps {
  availableTags: Array<{ id: string; name: string; is_active: boolean; created_at: string }>;
  selectedTagIds: string[];
  onChange: (tagIds: string[]) => void;
  isLoading?: boolean;
}

/**
 * Props dla DeckSelector
 */
export interface DeckSelectorProps {
  availableDecks: Array<{
    id: string;
    name: string;
    type: 'manual' | 'dynamic';
    card_count: number;
  }>;
  selectedDeckIds: string[];
  onChange: (deckIds: string[]) => void;
  isLoading?: boolean;
}

/**
 * Props dla SourceSection
 */
export interface SourceSectionProps {
  sourceMetadata: {
    excerpt: string;
    offsets: {
      start: number;
      end: number;
    };
  } | null;
}

/**
 * Props dla FSRSInfoSection
 */
export interface FSRSInfoSectionProps {
  state: CardState;
  due: string | null;
  reps: number;
  lastReview: string | null;
}

/**
 * Props dla ActionDropdownMenu
 */
export interface ActionDropdownMenuProps {
  hasBackup: boolean;
  onRollbackClick: () => void;
}

/**
 * Props dla RollbackConfirmDialog
 */
export interface RollbackConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading: boolean;
}

/**
 * Props dla DeleteConfirmDialog
 */
export interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading: boolean;
}

/**
 * Props dla UnsavedChangesDialog
 */
export interface UnsavedChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmLeave: () => void;
}

/**
 * Props dla ActionButtons
 */
export interface ActionButtonsProps {
  onSave: () => void;
  onDelete: () => void;
  isSaving: boolean;
  isDeleting: boolean;
  isDirty: boolean;
  hasValidationErrors: boolean;
}

/**
 * Stałe konfiguracyjne
 */
export const FLASHCARD_DETAIL_CONFIG = {
  MAX_CONTENT_LENGTH: 5000,
  MIN_CONTENT_LENGTH: 1,
  DEBOUNCE_PREVIEW_MS: 300,
  DRAFT_STORAGE_KEY_PREFIX: 'flashcard_draft_',
  FRONT_TRUNCATE_LENGTH: 50,
  AUTO_SAVE_DRAFT_MS: 5000,
} as const;

/**
 * Mapowanie stanów FSRS na konfigurację badge
 */
export const FSRS_STATE_CONFIG: Record<
  CardState,
  {
    label: string;
    className: string;
  }
> = {
  new: {
    label: 'Nowa',
    className: 'bg-blue-500 text-white',
  },
  learning: {
    label: 'W nauce',
    className: 'bg-yellow-500 text-white',
  },
  review: {
    label: 'Do powtórki',
    className: 'bg-green-500 text-white',
  },
  relearning: {
    label: 'Powtórna nauka',
    className: 'bg-orange-500 text-white',
  },
};

/**
 * Return type for useFlashcardDetail hook
 */
export interface UseFlashcardDetailReturn {
  // Dane
  flashcard: import('@/types').FlashcardDetailDTO | null;
  formState: FlashcardFormState;
  errors: FlashcardFormErrors;
  availableTags: import('@/types').TagDTO[];

  // Stan UI
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  isRollingBack: boolean;
  isDirty: boolean;
  canRollback: boolean;

  // Akcje formularza
  updateField: <K extends keyof FlashcardFormState>(field: K, value: FlashcardFormState[K]) => void;
  resetForm: () => void;

  // Akcje API
  saveFlashcard: () => Promise<void>;
  deleteFlashcard: () => Promise<void>;
  rollbackFlashcard: () => Promise<void>;

  // Walidacja
  validateForm: () => boolean;

  // Draft
  saveDraft: () => void;
  loadDraft: () => FlashcardFormState | null;
  clearDraft: () => void;
}

/**
 * Return type for useMarkdownPreview hook
 */
export interface UseMarkdownPreviewReturn {
  mode: MarkdownEditorMode;
  toggleMode: () => void;
  setMode: (mode: MarkdownEditorMode) => void;
}

/**
 * Return type for useUnsavedChangesWarning hook
 */
export interface UseUnsavedChangesWarningReturn {
  showDialog: boolean;
  pendingNavigation: string | null;
  confirmLeave: () => void;
  cancelLeave: () => void;
  setShowDialog: (show: boolean) => void;
}

/**
 * Options for useKeyboardShortcuts hook
 */
export interface UseKeyboardShortcutsOptions {
  onSave: () => void;
  onToggleMode?: () => void;
  disabled?: boolean;
}
