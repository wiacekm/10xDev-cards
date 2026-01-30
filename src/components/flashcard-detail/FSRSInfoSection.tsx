/**
 * FSRSInfoSection - Display FSRS learning state information
 *
 * Shows the current learning state, next review date, and review count
 * according to the FSRS algorithm.
 */

import { Calendar, RefreshCw, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { FSRSInfoSectionProps } from "./types";
import { FSRS_STATE_CONFIG } from "./types";

/**
 * Format date for display
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return "Nie zaplanowano";

  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Format date
    const formattedDate = date.toLocaleDateString("pl-PL", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });

    // Add relative time info
    if (diffDays === 0) {
      return `${formattedDate} (dzisiaj)`;
    } else if (diffDays === 1) {
      return `${formattedDate} (jutro)`;
    } else if (diffDays > 1 && diffDays <= 7) {
      return `${formattedDate} (za ${diffDays} dni)`;
    } else if (diffDays < 0) {
      return `${formattedDate} (zaległa)`;
    }

    return formattedDate;
  } catch {
    return "Nieprawidłowa data";
  }
}

/**
 * Format last review date
 */
function formatLastReview(dateString: string | null): string {
  if (!dateString) return "Nigdy";

  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return "Dzisiaj";
    } else if (diffDays === 1) {
      return "Wczoraj";
    } else if (diffDays <= 7) {
      return `${diffDays} dni temu`;
    }

    return date.toLocaleDateString("pl-PL", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  } catch {
    return "Nieznana";
  }
}

/**
 * FSRSInfoSection component for displaying FSRS state
 */
export function FSRSInfoSection({ state, due, reps, lastReview }: FSRSInfoSectionProps) {
  const stateConfig = FSRS_STATE_CONFIG[state];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Stan nauki
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-6">
          {/* State badge */}
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Status</span>
            <div>
              <Badge className={stateConfig.className}>{stateConfig.label}</Badge>
            </div>
          </div>

          {/* Next review */}
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Następna powtórka
            </span>
            <p className="text-sm font-medium">{formatDate(due)}</p>
          </div>

          {/* Review count */}
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              Liczba powtórek
            </span>
            <p className="text-sm font-medium">{reps}</p>
          </div>

          {/* Last review */}
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Ostatnia powtórka</span>
            <p className="text-sm font-medium">{formatLastReview(lastReview)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
