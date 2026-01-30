/**
 * FlashcardForm - Form component for editing flashcard content
 *
 * Contains MarkdownEditor for front/back content and TagSelector.
 */

import { MarkdownEditor } from './MarkdownEditor';
import { TagSelector } from './TagSelector';
import type { FlashcardFormState, FlashcardFormErrors } from './types';
import type { TagDTO } from '@/types';

interface FlashcardFormProps {
  formState: FlashcardFormState;
  errors: FlashcardFormErrors;
  onFieldChange: <K extends keyof FlashcardFormState>(
    field: K,
    value: FlashcardFormState[K]
  ) => void;
  isLoading: boolean;
  availableTags?: TagDTO[];
}

/**
 * FlashcardForm component for editing flashcard details
 */
export function FlashcardForm({
  formState,
  errors,
  onFieldChange,
  isLoading,
  availableTags = [],
}: FlashcardFormProps) {
  return (
    <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
      {/* Front content */}
      <MarkdownEditor
        label="Przód (pytanie)"
        value={formState.front}
        onChange={(value) => onFieldChange('front', value)}
        error={errors.front}
        placeholder="Wpisz treść pytania..."
        ariaLabel="Przód fiszki - treść pytania"
      />

      {/* Back content */}
      <MarkdownEditor
        label="Tył (odpowiedź)"
        value={formState.back}
        onChange={(value) => onFieldChange('back', value)}
        error={errors.back}
        placeholder="Wpisz treść odpowiedzi..."
        ariaLabel="Tył fiszki - treść odpowiedzi"
      />

      {/* Tags */}
      <TagSelector
        availableTags={availableTags}
        selectedTagIds={formState.tag_ids}
        onChange={(tagIds) => onFieldChange('tag_ids', tagIds)}
        isLoading={isLoading}
      />

      {errors.tag_ids && (
        <p className="text-sm text-destructive" role="alert">
          {errors.tag_ids}
        </p>
      )}
    </form>
  );
}
