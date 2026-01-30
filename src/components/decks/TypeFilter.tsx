/**
 * TypeFilter - Dropdown for filtering decks by type
 */

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { TypeFilterProps } from './types';
import { TYPE_FILTER_OPTIONS } from './types';

/**
 * Dropdown filter for deck type (all/manual/dynamic)
 */
export function TypeFilter({ value, onChange }: TypeFilterProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[140px]" aria-label="Filtruj po typie">
        <SelectValue placeholder="Typ talii" />
      </SelectTrigger>
      <SelectContent>
        {TYPE_FILTER_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
