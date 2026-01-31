/**
 * FlashcardPreviewItem - Single flashcard preview in accordion
 *
 * Displays a generated flashcard with:
 * - Collapsed: checkbox + truncated preview
 * - Expanded: full editing capabilities (front, back, tags)
 */

import * as React from "react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TagSelector } from "./TagSelector";
import type { FlashcardPreviewItemProps } from "./types";

/**
 * Truncate text to specified length with ellipsis
 */
function truncateText(text: string, maxLength = 80): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

/**
 * Get difficulty label and color
 */
function getDifficultyInfo(difficulty: number): { label: string; variant: "default" | "secondary" | "destructive" } {
  if (difficulty <= 0.3) return { label: "Easy", variant: "secondary" };
  if (difficulty <= 0.6) return { label: "Medium", variant: "default" };
  return { label: "Hard", variant: "destructive" };
}

/**
 * FlashcardPreviewItem component
 *
 * @param card - The editable card data
 * @param index - Card index in the list
 * @param isSelected - Whether the card is selected for saving
 * @param onSelectionChange - Callback when selection changes
 * @param onCardChange - Callback when card content changes
 * @param availableTags - List of available tags for selection
 */
export function FlashcardPreviewItem({
  card,
  index,
  isSelected,
  onSelectionChange,
  onCardChange,
  availableTags,
}: FlashcardPreviewItemProps) {
  const difficultyInfo = getDifficultyInfo(card.estimated_difficulty);
  const hasErrors = card.validationErrors.front || card.validationErrors.back;

  /**
   * Handle checkbox change
   */
  const handleCheckboxChange = React.useCallback(
    (checked: boolean) => {
      onSelectionChange(index, checked);
    },
    [index, onSelectionChange]
  );

  /**
   * Handle front text change
   */
  const handleFrontChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onCardChange(index, { editedFront: e.target.value });
    },
    [index, onCardChange]
  );

  /**
   * Handle back text change
   */
  const handleBackChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onCardChange(index, { editedBack: e.target.value });
    },
    [index, onCardChange]
  );

  /**
   * Handle tags change
   */
  const handleTagsChange = React.useCallback(
    (tags: typeof card.editedTags) => {
      onCardChange(index, { editedTags: tags });
    },
    [index, onCardChange, card]
  );

  /**
   * Stop propagation when clicking checkbox to prevent accordion toggle
   */
  const handleCheckboxClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  return (
    <AccordionItem
      value={`card-${index}`}
      data-testid={`generate-card-item-${index}`}
      className={cn("border rounded-lg px-4", hasErrors && "border-destructive", !isSelected && "opacity-60")}
    >
      <div className="flex items-start gap-3 py-4">
        {/* Selection checkbox - outside accordion trigger to avoid nested buttons */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleCheckboxClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleCheckboxClick(e as unknown as React.MouseEvent<HTMLDivElement>);
            }
          }}
          className="pt-0.5"
        >
          <Checkbox
            checked={isSelected}
            onCheckedChange={handleCheckboxChange}
            aria-label={`Select card ${index + 1}`}
          />
        </div>

        {/* Accordion trigger with card preview */}
        <AccordionTrigger className="hover:no-underline flex-1 py-0">
          <div className="flex-1 min-w-0 space-y-1 text-left">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Card {index + 1}</span>
              <Badge variant={difficultyInfo.variant} className="text-xs">
                {difficultyInfo.label}
              </Badge>
              {card.isDirty && (
                <Badge variant="outline" className="text-xs">
                  Edited
                </Badge>
              )}
            </div>
            <p className="text-sm font-medium truncate">
              <span className="text-muted-foreground">Q: </span>
              {truncateText(card.editedFront)}
            </p>
            <p className="text-sm text-muted-foreground truncate">
              <span>A: </span>
              {truncateText(card.editedBack)}
            </p>
          </div>
        </AccordionTrigger>
      </div>

      <AccordionContent className="pb-4">
        <div className="space-y-4 pt-2">
          {/* Front (Question) */}
          <div className="space-y-2">
            <Label htmlFor={`front-${index}`} className={cn(card.validationErrors.front && "text-destructive")}>
              Front (Question)
            </Label>
            <Textarea
              id={`front-${index}`}
              value={card.editedFront}
              onChange={handleFrontChange}
              placeholder="Enter the question..."
              className={cn(
                "min-h-[80px] resize-y",
                card.validationErrors.front && "border-destructive focus-visible:ring-destructive"
              )}
              aria-invalid={!!card.validationErrors.front}
              aria-describedby={card.validationErrors.front ? `front-error-${index}` : undefined}
            />
            {card.validationErrors.front && (
              <p id={`front-error-${index}`} className="text-xs text-destructive">
                {card.validationErrors.front}
              </p>
            )}
          </div>

          {/* Back (Answer) */}
          <div className="space-y-2">
            <Label htmlFor={`back-${index}`} className={cn(card.validationErrors.back && "text-destructive")}>
              Back (Answer)
            </Label>
            <Textarea
              id={`back-${index}`}
              value={card.editedBack}
              onChange={handleBackChange}
              placeholder="Enter the answer..."
              className={cn(
                "min-h-[80px] resize-y",
                card.validationErrors.back && "border-destructive focus-visible:ring-destructive"
              )}
              aria-invalid={!!card.validationErrors.back}
              aria-describedby={card.validationErrors.back ? `back-error-${index}` : undefined}
            />
            {card.validationErrors.back && (
              <p id={`back-error-${index}`} className="text-xs text-destructive">
                {card.validationErrors.back}
              </p>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <TagSelector selectedTags={card.editedTags} availableTags={availableTags} onTagsChange={handleTagsChange} />
          </div>

          {/* Source excerpt (read-only) */}
          {card.source?.excerpt && (
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-muted-foreground">Source Excerpt</Label>
              <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                &quot;{card.source.excerpt}&quot;
              </p>
            </div>
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
