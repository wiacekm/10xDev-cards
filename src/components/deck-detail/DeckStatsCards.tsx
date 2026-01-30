/**
 * DeckStatsCards - Statistics cards for deck detail view
 *
 * Displays total card count and due cards count in card format.
 */

import { Layers, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DeckStatsCardsProps } from "./types";

/**
 * Format card count with proper Polish grammar
 */
function formatCardCount(count: number): string {
  if (count === 1) return "1 karta";
  if (count >= 2 && count <= 4) return `${count} karty`;
  return `${count} kart`;
}

/**
 * Statistics cards showing total and due card counts
 */
export function DeckStatsCards({ totalCards, dueCards }: DeckStatsCardsProps) {
  const hasDueCards = dueCards > 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Cards */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-primary/10 p-3">
              <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Wszystkich kart</p>
              <p className="text-2xl font-bold">{totalCards}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Due Cards */}
      <Card
        className={cn(
          hasDueCards && "border-orange-200 bg-orange-50/50 dark:border-orange-900 dark:bg-orange-950/20"
        )}
      >
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "rounded-full p-3",
                hasDueCards
                  ? "bg-orange-100 dark:bg-orange-900/30"
                  : "bg-muted"
              )}
            >
              <Clock
                className={cn(
                  "h-5 w-5",
                  hasDueCards ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Do nauki</p>
              <p
                className={cn(
                  "text-2xl font-bold",
                  hasDueCards && "text-orange-600 dark:text-orange-400"
                )}
              >
                {dueCards}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
