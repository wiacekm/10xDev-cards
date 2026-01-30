/**
 * LiveCountBadge - Badge showing live count of matching cards for dynamic decks
 */

import { Badge } from "@/components/ui/badge";
import { Loader2, Hash } from "lucide-react";
import type { LiveCountBadgeProps } from "./types";

/**
 * Badge displaying live count of matching flashcards
 */
export function LiveCountBadge({ count, isLoading }: LiveCountBadgeProps) {
  if (isLoading) {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Liczenie...</span>
      </Badge>
    );
  }

  if (count === null) {
    return (
      <Badge variant="outline" className="gap-1">
        <Hash className="h-3 w-3" />
        <span>-</span>
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1">
      <Hash className="h-3 w-3" />
      <span>
        {count} {count === 1 ? "karta" : count >= 2 && count <= 4 ? "karty" : "kart"}
      </span>
    </Badge>
  );
}
