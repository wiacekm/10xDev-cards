/**
 * Export all components and types for the generate flashcards feature
 */

// Main view component
export { GenerateFlashcardsView } from './GenerateFlashcardsView';

// Sub-components
export { GenerationForm } from './GenerationForm';
export { GeneratedCardsReview } from './GeneratedCardsReview';
export { FlashcardPreviewItem } from './FlashcardPreviewItem';
export { BatchActionBar } from './BatchActionBar';
export { LimitsWidget } from './LimitsWidget';
export { CountdownTimer } from './CountdownTimer';
export { TagSelector } from './TagSelector';
export { LoadingOverlay } from './LoadingOverlay';
export { ErrorBoundary, withErrorBoundary } from './ErrorBoundary';
export { RateLimitAlert } from './RateLimitAlert';

// Hooks
export { useGenerateFlashcards, useUserLimits, useAvailableTags } from './hooks';

// Types
export type {
  GenerationViewState,
  GenerationFormData,
  EditableGeneratedCard,
  GenerationResult,
  SupportedLanguage,
  LanguageOption,
  ErrorState,
  LimitsWidgetProps,
  GenerationFormProps,
  LoadingOverlayProps,
  GeneratedCardsReviewProps,
  BatchActionBarProps,
  FlashcardPreviewItemProps,
  TagSelectorProps,
  CountdownTimerProps,
  UseGenerateFlashcardsReturn,
  UseUserLimitsReturn,
  UseAvailableTagsReturn,
} from './types';

// Constants
export { FORM_CONSTRAINTS, SUPPORTED_LANGUAGES, LIMITS_REFRESH_INTERVAL } from './types';

// Validation
export {
  GenerationFormSchema,
  EditedCardSchema,
  validateFormField,
  validateGenerationForm,
  validateEditedCard,
} from './validation';
