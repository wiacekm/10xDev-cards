/**
 * DeckCard - Single deck card component
 */

import { MoreHorizontal, Play, Pencil, Eye, Trash2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TypeBadge } from './TypeBadge';
import type { DeckCardProps } from './types';
import { cn } from '@/lib/utils';

/**
 * Format card count with proper Polish pluralization
 */
function formatCardCount(count: number): string {
  if (count === 1) return '1 karta';
  if (count >= 2 && count <= 4) return `${count} karty`;
  return `${count} kart`;
}

/**
 * Format due count with proper Polish pluralization
 */
function formatDueCount(count: number): string {
  if (count === 0) return 'brak do powtórki';
  if (count === 1) return '1 do powtórki';
  if (count >= 2 && count <= 4) return `${count} do powtórki`;
  return `${count} do powtórki`;
}

/**
 * Truncate text to specified length
 */
function truncateText(text: string | null, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

/**
 * Single deck card with actions
 */
export function DeckCard({
  deck,
  onStartLearning,
  onEdit,
  onDelete,
  onViewDetails,
}: DeckCardProps) {
  const hasDueCards = deck.card_count > 0; // Since DeckListItemDTO doesn't have due_count, we check card_count
  // Note: In production, you'd want due_count from API. For now we'll assume cards are available

  return (
    <Card
      className={cn(
        'flex flex-col transition-shadow hover:shadow-md',
        deck.is_archived && 'opacity-60'
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0 flex-1">
            <CardTitle className="text-lg leading-tight">
              <button
                onClick={onViewDetails}
                className="text-left hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                aria-label={`Zobacz szczegóły talii ${deck.name}`}
              >
                {deck.name}
              </button>
            </CardTitle>
            <div className="flex items-center gap-2">
              <TypeBadge type={deck.type} />
              {deck.is_archived && (
                <span className="text-xs text-muted-foreground">(zarchiwizowana)</span>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-shrink-0"
                aria-label={`Opcje dla talii ${deck.name}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onViewDetails}>
                <Eye className="mr-2 h-4 w-4" />
                Zobacz szczegóły
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="mr-2 h-4 w-4" />
                Edytuj
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Usuń
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-3">
        {deck.description ? (
          <CardDescription className="line-clamp-2">
            {truncateText(deck.description, 150)}
          </CardDescription>
        ) : (
          <CardDescription className="italic">Brak opisu</CardDescription>
        )}
        <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
          <span>{formatCardCount(deck.card_count)}</span>
          {/* Due count would be shown here if available from API */}
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t">
        <Button
          onClick={onStartLearning}
          disabled={!hasDueCards || deck.is_archived}
          className="w-full gap-2"
          aria-label={`Rozpocznij naukę talii ${deck.name}`}
          title={
            deck.is_archived
              ? 'Talia jest zarchiwizowana'
              : !hasDueCards
              ? 'Brak kart w talii'
              : undefined
          }
        >
          <Play className="h-4 w-4" />
          Rozpocznij naukę
        </Button>
      </CardFooter>
    </Card>
  );
}
