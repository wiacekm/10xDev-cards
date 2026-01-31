/**
 * FlashcardsSkeleton - Loading skeleton for the flashcards table
 *
 * Displays animated skeleton placeholders while data is loading
 */

import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/**
 * Number of skeleton rows to display
 */
const SKELETON_ROWS = 10;

export function FlashcardsSkeleton() {
  return (
    <div className="rounded-md border" data-testid="library-skeleton">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Skeleton className="h-4 w-4" />
            </TableHead>
            <TableHead className="min-w-[200px]">
              <Skeleton className="h-4 w-24" />
            </TableHead>
            <TableHead className="hidden md:table-cell">
              <Skeleton className="h-4 w-12" />
            </TableHead>
            <TableHead className="hidden sm:table-cell w-[120px]">
              <Skeleton className="h-4 w-12" />
            </TableHead>
            <TableHead className="hidden lg:table-cell w-[120px]">
              <Skeleton className="h-4 w-16" />
            </TableHead>
            <TableHead className="w-[50px]" />
          </TableRow>
        </TableHeader>

        <TableBody>
          {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
            <TableRow key={index}>
              {/* Checkbox */}
              <TableCell>
                <Skeleton className="h-4 w-4" />
              </TableCell>

              {/* Front content */}
              <TableCell>
                <Skeleton className="h-4 w-full max-w-[250px]" />
              </TableCell>

              {/* Tags */}
              <TableCell className="hidden md:table-cell">
                <div className="flex gap-1">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-12" />
                </div>
              </TableCell>

              {/* State */}
              <TableCell className="hidden sm:table-cell">
                <Skeleton className="h-5 w-16" />
              </TableCell>

              {/* Due date */}
              <TableCell className="hidden lg:table-cell">
                <Skeleton className="h-4 w-20" />
              </TableCell>

              {/* Actions */}
              <TableCell>
                <Skeleton className="h-8 w-8" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
