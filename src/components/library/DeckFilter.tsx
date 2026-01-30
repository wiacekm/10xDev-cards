/**
 * DeckFilter - Single-select dropdown for filtering by deck
 */

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { DeckFilterProps } from './types';

export function DeckFilter({ availableDecks, selectedDeckId, onChange }: DeckFilterProps) {
  /**
   * Handle value change - convert "all" to null
   */
  const handleValueChange = (value: string) => {
    onChange(value === 'all' ? null : value);
  };

  return (
    <Select value={selectedDeckId ?? 'all'} onValueChange={handleValueChange}>
      <SelectTrigger className="w-full sm:w-[200px]" aria-label="Filtruj po talii">
        <SelectValue placeholder="Wszystkie talie" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Wszystkie talie</SelectItem>
        {availableDecks.map((deck) => (
          <SelectItem key={deck.id} value={deck.id}>
            {deck.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
