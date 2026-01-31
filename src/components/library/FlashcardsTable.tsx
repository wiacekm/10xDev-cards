/**
 * FlashcardsTable - Table displaying list of flashcards
 *
 * Features:
 * - Select all checkbox in header
 * - Sortable column headers (visual only, sorting handled by parent)
 * - Responsive columns (some hidden on mobile)
 */

import { useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { FlashcardTableRow } from "./FlashcardTableRow";
import type { FlashcardsTableProps } from "./types";

export function FlashcardsTable({
  flashcards,
  selectedIds,
  onSelectionChange,
  onSelectAll,
  onRowClick,
  onEdit,
  onDelete,
  isAllSelected,
}: FlashcardsTableProps) {
  /**
   * Handle select all checkbox change
   */
  const handleSelectAllChange = useCallback(
    (checked: boolean) => {
      onSelectAll(checked);
    },
    [onSelectAll]
  );

  /**
   * Check if some (but not all) items are selected
   */
  const isSomeSelected = selectedIds.size > 0 && !isAllSelected;

  return (
    <div className="rounded-md border" role="region" aria-label="Tabela fiszek" data-testid="library-table">
      <Table>
        <TableHeader>
          <TableRow>
            {/* Select all checkbox */}
            <TableHead className="w-[50px]">
              <Checkbox
                checked={isAllSelected}
                onCheckedChange={handleSelectAllChange}
                aria-label="Zaznacz wszystkie fiszki na tej stronie"
                // Show indeterminate state when some selected
                {...(isSomeSelected && { "data-state": "indeterminate" })}
              />
            </TableHead>

            {/* Front column */}
            <TableHead className="min-w-[200px]" scope="col">
              Treść (przód)
            </TableHead>

            {/* Tags column - hidden on mobile */}
            <TableHead className="hidden md:table-cell" scope="col">
              Tagi
            </TableHead>

            {/* State column - hidden on small screens */}
            <TableHead className="hidden sm:table-cell w-[120px]" scope="col">
              Stan
            </TableHead>

            {/* Due date column - hidden on small/medium screens */}
            <TableHead className="hidden lg:table-cell w-[120px]" scope="col">
              Termin
            </TableHead>

            {/* Actions column */}
            <TableHead className="w-[50px]" scope="col">
              <span className="sr-only">Akcje</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {flashcards.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                Brak fiszek do wyświetlenia
              </TableCell>
            </TableRow>
          ) : (
            flashcards.map((flashcard) => (
              <FlashcardTableRow
                key={flashcard.id}
                flashcard={flashcard}
                isSelected={selectedIds.has(flashcard.id)}
                onSelectionChange={(selected) => onSelectionChange(flashcard.id, selected)}
                onRowClick={() => onRowClick(flashcard.id)}
                onEdit={() => onEdit(flashcard.id)}
                onDelete={() => onDelete(flashcard.id)}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
