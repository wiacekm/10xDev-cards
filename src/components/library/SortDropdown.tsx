/**
 * SortDropdown - Dropdown for selecting sort order
 *
 * Allows users to sort flashcards by:
 * - Created date (newest/oldest)
 * - Updated date (newest)
 * - Due date (nearest)
 */

import { ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SortDropdownProps, SortOption } from "./types";
import { SORT_OPTIONS } from "./types";

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as SortOption)}>
      <SelectTrigger
        className="w-full sm:w-[240px]"
        aria-label="Sortowanie"
        data-testid="library-sort-dropdown"
      >
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <SelectValue placeholder="Sortuj według..." />
        </div>
      </SelectTrigger>
      <SelectContent>
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
