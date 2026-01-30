/**
 * FlashcardDetailContent - Main content component for flashcard detail view
 *
 * Manages state, data fetching, and coordinates between sections.
 * Uses React Query for data fetching and mutations.
 */

import { useCallback, useState } from 'react';
import type { FlashcardDetailContentProps } from './types';
import { useFlashcardDetail } from './hooks/useFlashcardDetail';
import { useUnsavedChangesWarning } from './hooks/useUnsavedChangesWarning';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Breadcrumbs } from './Breadcrumbs';
import { FlashcardDetailHeader } from './FlashcardDetailHeader';
import { FlashcardForm } from './FlashcardForm';
import { SourceSection } from './SourceSection';
import { FSRSInfoSection } from './FSRSInfoSection';
import { ActionButtons } from './ActionButtons';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { RollbackConfirmDialog } from './RollbackConfirmDialog';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Main content component for flashcard detail view
 */
export function FlashcardDetailContent({ flashcardId }: FlashcardDetailContentProps) {
  // Dialog states
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isRollbackDialogOpen, setIsRollbackDialogOpen] = useState(false);

  // Use the main flashcard detail hook
  const {
    flashcard,
    formState,
    errors,
    availableTags,
    isLoading,
    isSaving,
    isDeleting,
    isRollingBack,
    isDirty,
    canRollback,
    updateField,
    saveFlashcard,
    deleteFlashcard,
    rollbackFlashcard,
    validateForm,
  } = useFlashcardDetail(flashcardId);

  // Unsaved changes warning
  const { showDialog, setShowDialog, confirmLeave, cancelLeave } = useUnsavedChangesWarning(isDirty);

  // Keyboard shortcuts
  const handleSave = useCallback(async () => {
    if (!isDirty || !validateForm()) return;
    await saveFlashcard();
  }, [isDirty, validateForm, saveFlashcard]);

  useKeyboardShortcuts({
    onSave: handleSave,
    disabled: isLoading || isSaving,
  });

  // Handle delete confirmation
  const handleDeleteClick = useCallback(() => {
    setIsDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    await deleteFlashcard();
    setIsDeleteDialogOpen(false);
  }, [deleteFlashcard]);

  // Handle rollback confirmation
  const handleRollbackClick = useCallback(() => {
    setIsRollbackDialogOpen(true);
  }, []);

  const handleRollbackConfirm = useCallback(async () => {
    await rollbackFlashcard();
    setIsRollbackDialogOpen(false);
  }, [rollbackFlashcard]);

  // Loading state
  if (isLoading) {
    return <FlashcardDetailSkeleton />;
  }

  // Not found state
  if (!flashcard) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <h2 className="text-xl font-semibold text-muted-foreground">Fiszka nie została znaleziona</h2>
        <a href="/app/library" className="mt-4 text-primary hover:underline">
          Powrót do biblioteki
        </a>
      </div>
    );
  }

  const hasValidationErrors = Object.keys(errors).length > 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <Breadcrumbs flashcardFront={flashcard.front} />

      {/* Header with actions */}
      <FlashcardDetailHeader hasBackup={flashcard.has_backup} onRollbackClick={handleRollbackClick} />

      {/* Main form */}
      <Card>
        <CardContent className="pt-6">
          <FlashcardForm
            formState={formState}
            errors={errors}
            onFieldChange={updateField}
            isLoading={isSaving}
            availableTags={availableTags}
          />
        </CardContent>
      </Card>

      {/* Source Section (for AI-generated flashcards) */}
      {flashcard.source_metadata && <SourceSection sourceMetadata={flashcard.source_metadata} />}

      {/* FSRS Info Section */}
      <FSRSInfoSection
        state={flashcard.state}
        due={flashcard.due}
        reps={flashcard.reps}
        lastReview={flashcard.last_review}
      />

      {/* Action Buttons */}
      <ActionButtons
        onSave={handleSave}
        onDelete={handleDeleteClick}
        isSaving={isSaving}
        isDeleting={isDeleting}
        isDirty={isDirty}
        hasValidationErrors={hasValidationErrors}
      />

      {/* Dialogs */}
      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
      />

      <RollbackConfirmDialog
        open={isRollbackDialogOpen}
        onOpenChange={setIsRollbackDialogOpen}
        onConfirm={handleRollbackConfirm}
        isLoading={isRollingBack}
      />

      <UnsavedChangesDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        onConfirmLeave={confirmLeave}
      />
    </div>
  );
}

/**
 * Skeleton component for loading state
 */
function FlashcardDetailSkeleton() {
  return (
    <div className="space-y-6">
      {/* Breadcrumbs skeleton */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-4" />
        <Skeleton className="h-4 w-32" />
      </div>

      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-10 rounded-md" />
      </div>

      {/* Form skeleton */}
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardContent>
      </Card>

      {/* FSRS skeleton */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-6 w-24" />
          </div>
        </CardContent>
      </Card>

      {/* Action buttons skeleton */}
      <div className="flex gap-4 justify-end">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
}
