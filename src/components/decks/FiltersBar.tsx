/**
 * FiltersBar - Filter controls bar for decks list
 */

import { TypeFilter } from './TypeFilter';
import { ArchivedToggle } from './ArchivedToggle';
import type { FiltersBarProps } from './types';

/**
 * Bar containing filter controls for decks list
 */
export function FiltersBar({ filters, onFiltersChange }: FiltersBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <TypeFilter
        value={filters.type}
        onChange={(type) => onFiltersChange({ type })}
      />
      <ArchivedToggle
        checked={filters.include_archived}
        onCheckedChange={(checked) => onFiltersChange({ include_archived: checked })}
      />
    </div>
  );
}
