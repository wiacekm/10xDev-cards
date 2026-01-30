/**
 * StateFilter - Single-select dropdown for filtering by FSRS card state
 *
 * Options: All, New, Learning, Review, Relearning
 */

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { StateFilterProps, StateFilterOption } from './types';
import { STATE_OPTIONS } from './types';

export function StateFilter({ value, onChange }: StateFilterProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as StateFilterOption)}>
      <SelectTrigger className="w-full sm:w-[180px]" aria-label="Filtruj po stanie">
        <SelectValue placeholder="Stan karty" />
      </SelectTrigger>
      <SelectContent>
        {STATE_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
