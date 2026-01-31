/**
 * DecksSkeleton - Loading skeleton for decks grid
 */

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { DecksSkeletonProps } from "./types";

/**
 * Single deck card skeleton
 */
function DeckCardSkeleton() {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 pb-3">
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="flex gap-4 mt-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </CardContent>
      <CardFooter className="pt-3 border-t">
        <Skeleton className="h-9 w-full" />
      </CardFooter>
    </Card>
  );
}

/**
 * Skeleton grid for loading state
 */
export function DecksSkeleton({ count = 6 }: DecksSkeletonProps) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      role="status"
      aria-label="Ładowanie talii..."
      data-testid="decks-skeleton"
    >
      {Array.from({ length: count }).map((_, index) => (
        <DeckCardSkeleton key={index} />
      ))}
      <span className="sr-only">Ładowanie talii...</span>
    </div>
  );
}
