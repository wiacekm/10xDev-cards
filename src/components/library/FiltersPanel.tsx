/**
 * FiltersPanel - Container for all filter controls
 *
 * Responsive layout:
 * - Desktop: Grid with filters in one row
 * - Mobile: Stacked filters
 */

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TagsFilter } from './TagsFilter';
import { DeckFilter } from './DeckFilter';
import { StateFilter } from './StateFilter';
import { ArchivedToggle } from './ArchivedToggle';
import type { FiltersPanelProps } from './types';

export function FiltersPanel({
  filters,
  onFiltersChange,
  availableTags,
  availableDecks,
  onClearFilters,
}: FiltersPanelProps) {
  /**
   * Check if any filter is active (non-default)
   */
  const hasActiveFilters =
    filters.tags.length > 0 ||
    filters.deck_id !== null ||
    filters.state !== 'all' ||
    filters.archived !== false;

  return (
    <div 
      className="flex flex-col gap-4"
      role="search"
      aria-label="Filtry fiszek"
    >
      {/* Filters row - responsive grid on larger screens */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-start gap-3">
        {/* Tags filter */}
        <div className="w-full sm:w-auto">
          <TagsFilter
            availableTags={availableTags}
            selectedTagIds={filters.tags}
            onChange={(tags) => onFiltersChange({ tags })}
          />
        </div>

        {/* Deck filter */}
        <div className="w-full sm:w-auto">
          <DeckFilter
            availableDecks={availableDecks}
            selectedDeckId={filters.deck_id}
            onChange={(deck_id) => onFiltersChange({ deck_id })}
          />
        </div>

        {/* State filter */}
        <div className="w-full sm:w-auto">
          <StateFilter
            value={filters.state}
            onChange={(state) => onFiltersChange({ state })}
          />
        </div>

        {/* Archived toggle */}
        <div className="flex items-center h-10 px-1">
          <ArchivedToggle
            checked={filters.archived}
            onCheckedChange={(archived) => onFiltersChange({ archived })}
          />
        </div>

        {/* Clear filters button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-10 text-muted-foreground hover:text-foreground w-full sm:w-auto"
            aria-label="Wyczyść wszystkie filtry"
          >
            <X className="h-4 w-4 mr-1" aria-hidden="true" />
            Wyczyść filtry
          </Button>
        )}
      </div>
    </div>
  );
}
