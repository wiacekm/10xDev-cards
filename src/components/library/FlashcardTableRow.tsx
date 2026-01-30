/**
 * FlashcardTableRow - Single row in the flashcards table
 *
 * Features:
 * - Checkbox for selection
 * - Truncated front text (clickable)
 * - Tags as badges
 * - State badge (color-coded)
 * - Due date (formatted)
 * - Actions dropdown menu
 */

import { memo, useCallback } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { TableCell, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { FlashcardTableRowProps } from './types';
import { STATE_BADGE_CONFIG } from './types';

/**
 * Truncate text to specified length
 */
function truncateText(text: string, maxLength: number = 100): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

/**
 * Format due date for display
 */
function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return '—';

  const date = new Date(dueDate);
  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return `${Math.abs(diffDays)} dni temu`;
  } else if (diffDays === 0) {
    return 'Dzisiaj';
  } else if (diffDays === 1) {
    return 'Jutro';
  } else if (diffDays <= 7) {
    return `Za ${diffDays} dni`;
  } else {
    return date.toLocaleDateString('pl-PL', {
      day: 'numeric',
      month: 'short',
    });
  }
}

/**
 * Get due date styling based on urgency
 */
function getDueDateClassName(dueDate: string | null): string {
  if (!dueDate) return 'text-muted-foreground';

  const date = new Date(dueDate);
  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'text-destructive font-medium';
  if (diffDays === 0) return 'text-orange-600 font-medium';
  if (diffDays <= 2) return 'text-yellow-600';
  return 'text-muted-foreground';
}

function FlashcardTableRowComponent({
  flashcard,
  isSelected,
  onSelectionChange,
  onRowClick,
  onEdit,
  onDelete,
}: FlashcardTableRowProps) {
  const stateConfig = STATE_BADGE_CONFIG[flashcard.state];

  /**
   * Handle checkbox click - prevent row click
   */
  const handleCheckboxClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
    },
    []
  );

  /**
   * Handle checkbox change
   */
  const handleCheckboxChange = useCallback(
    (checked: boolean) => {
      onSelectionChange(checked);
    },
    [onSelectionChange]
  );

  /**
   * Handle actions menu click - prevent row click
   */
  const handleActionsClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  /**
   * Handle edit action
   */
  const handleEdit = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onEdit();
    },
    [onEdit]
  );

  /**
   * Handle delete action
   */
  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete();
    },
    [onDelete]
  );

  return (
    <TableRow
      className={cn(
        'cursor-pointer hover:bg-muted/50 transition-colors',
        isSelected && 'bg-muted/30'
      )}
      onClick={onRowClick}
      data-testid={`flashcard-row-${flashcard.id}`}
    >
      {/* Checkbox cell */}
      <TableCell className="w-[50px]" onClick={handleCheckboxClick}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={handleCheckboxChange}
          aria-label={`Zaznacz fiszkę: ${truncateText(flashcard.front, 30)}`}
        />
      </TableCell>

      {/* Front content cell */}
      <TableCell className="max-w-[300px]">
        <span className="block truncate" title={flashcard.front}>
          {truncateText(flashcard.front)}
        </span>
      </TableCell>

      {/* Tags cell */}
      <TableCell className="hidden md:table-cell">
        <div className="flex flex-wrap gap-1">
          {flashcard.tags.slice(0, 3).map((tag) => (
            <Badge key={tag.id} variant="outline" className="text-xs">
              {tag.name}
            </Badge>
          ))}
          {flashcard.tags.length > 3 && (
            <Badge variant="outline" className="text-xs">
              +{flashcard.tags.length - 3}
            </Badge>
          )}
        </div>
      </TableCell>

      {/* State cell */}
      <TableCell className="hidden sm:table-cell">
        <Badge className={cn('text-xs', stateConfig.className)}>
          {stateConfig.label}
        </Badge>
      </TableCell>

      {/* Due date cell */}
      <TableCell className="hidden lg:table-cell">
        <span className={cn('text-sm', getDueDateClassName(flashcard.due))}>
          {formatDueDate(flashcard.due)}
        </span>
      </TableCell>

      {/* Actions cell */}
      <TableCell className="w-[50px]" onClick={handleActionsClick}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              aria-label="Otwórz menu akcji"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleEdit}>
              <Pencil className="mr-2 h-4 w-4" />
              Edytuj
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleDelete}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Usuń
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

// Memoize to prevent unnecessary re-renders
export const FlashcardTableRow = memo(FlashcardTableRowComponent);
