/**
 * GeneratedCardsReview - Container for reviewing generated flashcards
 *
 * Displays the list of generated cards in an accordion with:
 * - BatchActionBar for bulk actions
 * - FlashcardPreviewItem for each card
 * - Auto-expand first card on mount
 * - Keyboard navigation support
 */

import * as React from "react";
import { Accordion } from "@/components/ui/accordion";
import { BatchActionBar } from "./BatchActionBar";
import { FlashcardPreviewItem } from "./FlashcardPreviewItem";
import type { GeneratedCardsReviewProps, EditableGeneratedCard } from "./types";

/**
 * GeneratedCardsReview component
 *
 * @param batchId - ID of the current batch
 * @param cards - List of editable generated cards
 * @param onCardsChange - Callback when cards are modified
 * @param onSave - Callback to save selected cards
 * @param onCancel - Callback to cancel and discard
 * @param isSaving - Whether save is in progress
 * @param availableTags - List of available tags
 */
export function GeneratedCardsReview({
  cards,
  onCardsChange,
  onSave,
  onCancel,
  isSaving,
  availableTags,
}: GeneratedCardsReviewProps) {
  // Ref for the container to manage focus
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Calculate selection state
  const selectedCount = React.useMemo(() => cards.filter((card) => card.isSelected).length, [cards]);

  const allSelected = React.useMemo(() => cards.length > 0 && cards.every((card) => card.isSelected), [cards]);

  // Count of cards with validation errors
  const cardsWithErrors = React.useMemo(
    () => cards.filter((card) => card.isSelected && (card.validationErrors.front || card.validationErrors.back)).length,
    [cards]
  );

  // Default expanded cards (first card expanded by default)
  const [expandedCards, setExpandedCards] = React.useState<string[]>(() => {
    return cards.length > 0 ? [`card-0`] : [];
  });

  // Focus on container when mounted (after generation completes)
  React.useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      containerRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  /**
   * Handle select all toggle
   */
  const handleSelectAllChange = React.useCallback(
    (checked: boolean) => {
      const updatedCards = cards.map((card) => ({
        ...card,
        isSelected: checked,
      }));
      onCardsChange(updatedCards);
    },
    [cards, onCardsChange]
  );

  /**
   * Handle single card selection change
   */
  const handleSelectionChange = React.useCallback(
    (index: number, selected: boolean) => {
      const updatedCards = cards.map((card) => (card.index === index ? { ...card, isSelected: selected } : card));
      onCardsChange(updatedCards);
    },
    [cards, onCardsChange]
  );

  /**
   * Handle card content change
   */
  const handleCardChange = React.useCallback(
    (index: number, updates: Partial<EditableGeneratedCard>) => {
      const updatedCards = cards.map((card) => {
        if (card.index !== index) return card;

        const updatedCard = { ...card, ...updates };

        // Check if card was edited
        const isDirty =
          updatedCard.editedFront !== card.front ||
          updatedCard.editedBack !== card.back ||
          JSON.stringify(updatedCard.editedTags) !== JSON.stringify(card.suggested_tags);

        // Validate content
        const validationErrors: { front?: string; back?: string } = {};
        if (updatedCard.editedFront.trim().length === 0) {
          validationErrors.front = "Front cannot be empty";
        }
        if (updatedCard.editedBack.trim().length === 0) {
          validationErrors.back = "Back cannot be empty";
        }

        return {
          ...updatedCard,
          isDirty,
          validationErrors,
        };
      });

      onCardsChange(updatedCards);
    },
    [cards, onCardsChange]
  );

  /**
   * Handle save action
   */
  const handleSave = React.useCallback(() => {
    const selectedCards = cards.filter((card) => card.isSelected);
    onSave(selectedCards);
  }, [cards, onSave]);

  return (
    <div
      ref={containerRef}
      className="space-y-4"
      tabIndex={-1}
      role="region"
      aria-label="Review generated flashcards"
      data-testid="generate-review-section"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold" data-testid="generate-review-heading">
            Review Generated Cards
          </h2>
          <p className="text-sm text-muted-foreground">
            Review, edit, and select the flashcards you want to save.
            {cardsWithErrors > 0 && (
              <span className="text-destructive ml-1">
                ({cardsWithErrors} card{cardsWithErrors !== 1 ? "s" : ""} with errors)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Batch action bar */}
      <BatchActionBar
        totalCount={cards.length}
        selectedCount={selectedCount}
        allSelected={allSelected}
        onSelectAllChange={handleSelectAllChange}
        onSave={handleSave}
        onCancel={onCancel}
        isSaving={isSaving}
      />

      {/* Cards accordion */}
      <Accordion type="multiple" value={expandedCards} onValueChange={setExpandedCards} className="space-y-2">
        {cards.map((card) => (
          <FlashcardPreviewItem
            key={card.index}
            card={card}
            index={card.index}
            isSelected={card.isSelected}
            onSelectionChange={handleSelectionChange}
            onCardChange={handleCardChange}
            availableTags={availableTags}
          />
        ))}
      </Accordion>

      {/* Empty state */}
      {cards.length === 0 && (
        <div className="text-center py-12 text-muted-foreground" role="status">
          No cards to review. Generate some flashcards first.
        </div>
      )}

      {/* Keyboard hints (screen reader only) */}
      <div className="sr-only" aria-live="polite">
        Use Tab to navigate between cards. Press Space or Enter to expand a card. Use checkboxes to select cards for
        saving.
      </div>
    </div>
  );
}
