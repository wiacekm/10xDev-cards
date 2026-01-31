/**
 * DecksHeader - Header section for decks list with title, filters and create button
 */

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FiltersBar } from "./FiltersBar";
import type { DecksHeaderProps } from "./types";

/**
 * Header section with title, filters and create deck button
 */
export function DecksHeader({ onCreateClick, filters, onFiltersChange, totalCount }: DecksHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      {/* Title and Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div data-testid="decks-heading">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Moje Talie</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Zarządzaj swoimi taliami i rozpoczynaj sesje nauki
          </p>
        </div>
        <Button onClick={onCreateClick} className="gap-2 sm:self-start" data-testid="decks-create-button">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Utwórz talię
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <FiltersBar filters={filters} onFiltersChange={onFiltersChange} />
        {totalCount !== undefined && (
          <p className="text-sm text-muted-foreground">
            {totalCount === 1
              ? "1 talia"
              : totalCount >= 2 && totalCount <= 4
                ? `${totalCount} talie`
                : `${totalCount} talii`}
          </p>
        )}
      </div>
    </header>
  );
}
