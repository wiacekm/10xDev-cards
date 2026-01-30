/**
 * ArchivedToggle - Checkbox to toggle visibility of archived flashcards
 */

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { ArchivedToggleProps } from './types';

export function ArchivedToggle({ checked, onCheckedChange }: ArchivedToggleProps) {
  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id="show-archived"
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby="archived-description"
      />
      <Label
        htmlFor="show-archived"
        className="text-sm font-normal cursor-pointer select-none"
      >
        Pokaż zarchiwizowane
      </Label>
    </div>
  );
}
