/**
 * SearchResultItem - Single item in search results list
 *
 * Displays flashcard front content with tags and checkbox for selection.
 */

import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { SearchResultItemProps } from "./types";

/**
 * Truncate text to specified length with ellipsis
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

/**
 * Single search result item with checkbox
 */
export function SearchResultItem({ flashcard, isSelected, onToggleSelect }: SearchResultItemProps) {
  const truncatedFront = truncateText(flashcard.front, 80);
  const hasTags = flashcard.tags.length > 0;

  /**
   * Handle click on the entire row
   */
  const handleRowClick = () => {
    onToggleSelect();
  };

  /**
   * Handle keyboard interaction
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleSelect();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
        "hover:bg-accent/50",
        isSelected && "bg-accent border-primary"
      )}
      aria-pressed={isSelected}
    >
      {/* Checkbox */}
      <Checkbox
        checked={isSelected}
        onCheckedChange={() => onToggleSelect()}
        onClick={(e) => e.stopPropagation()}
        className="mt-0.5 flex-shrink-0"
        aria-label={`Zaznacz fiszkę: ${truncatedFront}`}
      />

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1">
        {/* Front text */}
        <p className="text-sm font-medium leading-snug">{truncatedFront}</p>

        {/* Tags */}
        {hasTags && (
          <div className="flex flex-wrap gap-1">
            {flashcard.tags.slice(0, 3).map((tag) => (
              <Badge key={tag.id} variant="secondary" className="text-xs">
                {tag.name}
              </Badge>
            ))}
            {flashcard.tags.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{flashcard.tags.length - 3}
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
