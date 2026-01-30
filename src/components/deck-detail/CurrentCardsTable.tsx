/**
 * CurrentCardsTable - Table displaying flashcards in a deck
 *
 * Shows flashcard content, tags, due date, and remove action.
 * Responsive design hides some columns on mobile.
 */

import { Loader2, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CurrentCardsTableProps } from "./types";

/**
 * Truncate text to specified length with ellipsis
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

/**
 * Format due date for display
 */
function formatDueDate(due: string | null): string {
  if (!due) return "—";

  const dueDate = new Date(due);
  const now = new Date();
  const diffDays = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return `${Math.abs(diffDays)} dni temu`;
  }
  if (diffDays === 0) {
    return "Dzisiaj";
  }
  if (diffDays === 1) {
    return "Jutro";
  }
  if (diffDays <= 7) {
    return `Za ${diffDays} dni`;
  }

  return dueDate.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
  });
}

/**
 * Get due date styling based on urgency
 */
function getDueDateClassName(due: string | null): string {
  if (!due) return "text-muted-foreground";

  const dueDate = new Date(due);
  const now = new Date();
  const diffDays = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return "text-red-600 dark:text-red-400 font-medium";
  }
  if (diffDays === 0) {
    return "text-orange-600 dark:text-orange-400 font-medium";
  }
  if (diffDays <= 3) {
    return "text-yellow-600 dark:text-yellow-400";
  }

  return "text-muted-foreground";
}

/**
 * Table displaying flashcards in the deck
 */
export function CurrentCardsTable({
  cards,
  onRowClick,
  onRemoveClick,
  removingCardId,
}: CurrentCardsTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50%]">Treść</TableHead>
            <TableHead className="hidden md:table-cell">Tagi</TableHead>
            <TableHead className="hidden sm:table-cell">Termin</TableHead>
            <TableHead className="w-[80px] text-right">Akcje</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cards.map((card) => {
            const isRemoving = removingCardId === card.id;
            const truncatedFront = truncateText(card.front, 100);
            const hasTags = card.tags.length > 0;

            return (
              <TableRow
                key={card.id}
                className={cn(
                  "cursor-pointer hover:bg-muted/50 transition-colors",
                  isRemoving && "opacity-50"
                )}
                onClick={() => !isRemoving && onRowClick(card.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isRemoving) {
                    onRowClick(card.id);
                  }
                  if (e.key === "Delete" && !isRemoving) {
                    e.preventDefault();
                    onRemoveClick(card.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Otwórz fiszkę: ${truncatedFront}`}
              >
                {/* Content */}
                <TableCell className="font-medium">
                  <span className="line-clamp-2">{truncatedFront}</span>
                </TableCell>

                {/* Tags - hidden on mobile */}
                <TableCell className="hidden md:table-cell">
                  {hasTags ? (
                    <div className="flex flex-wrap gap-1">
                      {card.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag.id} variant="secondary" className="text-xs">
                          {tag.name}
                        </Badge>
                      ))}
                      {card.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{card.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </TableCell>

                {/* Due date - hidden on smallest screens */}
                <TableCell className="hidden sm:table-cell">
                  <span className={cn("text-sm", getDueDateClassName(card.due))}>
                    {formatDueDate(card.due)}
                  </span>
                </TableCell>

                {/* Actions */}
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveClick(card.id);
                    }}
                    disabled={isRemoving}
                    aria-label={`Usuń fiszkę z talii: ${truncatedFront}`}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    {isRemoving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
