/**
 * GenerateFlashcardsView - Main container component for flashcard generation
 *
 * Orchestrates the entire generation flow:
 * - Form for input text and generation settings
 * - Limits widget showing user quotas
 * - Loading overlay during generation
 * - Review section for generated cards
 */

import * as React from "react";
import { Toaster } from "../ui/sonner";
import { Card, CardContent } from "../ui/card";
import { useGenerateFlashcards, useUserLimits, useAvailableTags } from "./hooks";
import { GenerationForm } from "./GenerationForm";
import { LimitsWidget } from "./LimitsWidget";
import { LoadingOverlay } from "./LoadingOverlay";
import { GeneratedCardsReview } from "./GeneratedCardsReview";
import { ErrorBoundary } from "./ErrorBoundary";
import { RateLimitAlert } from "./RateLimitAlert";
import type { GenerationFormData } from "./types";

/**
 * Inner component containing the main logic
 * Separated to allow ErrorBoundary wrapping
 */
function GenerateFlashcardsViewInner() {
  // Initialize hooks
  const { tags, isLoading: isTagsLoading } = useAvailableTags();
  const { limits, isLoading: isLimitsLoading, refetch: refetchLimits, isWithinLimits } = useUserLimits();

  const {
    viewState,
    setFormData,
    batchId,
    cards,
    updateCard,
    generate,
    saveSelected,
    cancel,
    isGenerating,
    isSaving,
    error,
  } = useGenerateFlashcards(tags);

  /**
   * Handle form submission
   */
  const handleFormSubmit = React.useCallback(
    async (data: GenerationFormData) => {
      setFormData(data);
      await generate(data); // Pass form data directly to avoid state timing issues
    },
    [setFormData, generate]
  );

  /**
   * Handle cards change from review
   */
  const handleCardsChange = React.useCallback(
    (updatedCards: typeof cards) => {
      // Update each card individually through the hook
      updatedCards.forEach((card, idx) => {
        if (JSON.stringify(card) !== JSON.stringify(cards[idx])) {
          updateCard(card.index, card);
        }
      });
    },
    [cards, updateCard]
  );

  /**
   * Handle save from review
   */
  const handleSave = React.useCallback(async () => {
    await saveSelected();
    // Refetch limits after successful save
    await refetchLimits();
  }, [saveSelected, refetchLimits]);

  /**
   * Handle cancel from review
   */
  const handleCancel = React.useCallback(() => {
    cancel();
  }, [cancel]);

  // Determine if form should be disabled
  const isFormDisabled = !isWithinLimits || isTagsLoading;

  // Determine rate limit type for alert
  const getRateLimitType = (): "tokens" | "generations" | "both" | null => {
    if (!limits) return null;
    const tokensExceeded = limits.tokens.remaining <= 0;
    const generationsExceeded = limits.generations.remaining <= 0;

    if (tokensExceeded && generationsExceeded) return "both";
    if (tokensExceeded) return "tokens";
    if (generationsExceeded) return "generations";
    return null;
  };

  const rateLimitType = getRateLimitType();

  return (
    <div className="flex flex-col gap-6" data-testid="generate-page">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="generate-heading">
          Generate Flashcards
        </h1>
        <p className="text-muted-foreground" data-testid="generate-description">
          Paste your study material and let AI create flashcards for you.
        </p>
      </div>

      {/* Rate limit alert */}
      {rateLimitType && limits && viewState === "idle" && (
        <RateLimitAlert resetAt={limits.reset_at} type={rateLimitType} />
      )}

      {/* Error display */}
      {error && viewState === "idle" && !rateLimitType && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Main content - conditional rendering based on viewState */}
      {viewState === "idle" || viewState === "generating" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          {/* Form section */}
          <Card>
            <CardContent className="pt-6">
              <GenerationForm
                onSubmit={handleFormSubmit}
                isGenerating={isGenerating}
                isDisabled={isFormDisabled}
                availableTags={tags}
              />
            </CardContent>
          </Card>

          {/* Sidebar section */}
          <div className="space-y-6">
            {/* Limits widget */}
            <LimitsWidget limits={limits} isLoading={isLimitsLoading} onRefresh={refetchLimits} />

            {/* Quick tips */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-medium mb-2">Tips for best results</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Use clear, well-structured text</li>
                  <li>• Include key concepts and definitions</li>
                  <li>• Longer text = more context = better cards</li>
                  <li>• Review and edit generated cards</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* Review section - shown when reviewing or saving */
        <GeneratedCardsReview
          batchId={batchId || ""}
          cards={cards}
          onCardsChange={handleCardsChange}
          onSave={handleSave}
          onCancel={handleCancel}
          isSaving={isSaving}
          availableTags={tags}
        />
      )}

      {/* Loading overlay - shown during generation */}
      {isGenerating && <LoadingOverlay />}

      {/* Toast notifications */}
      <Toaster richColors position="top-right" />
    </div>
  );
}

/**
 * Main exported component wrapped with ErrorBoundary
 */
export function GenerateFlashcardsView() {
  return (
    <ErrorBoundary>
      <GenerateFlashcardsViewInner />
    </ErrorBoundary>
  );
}
