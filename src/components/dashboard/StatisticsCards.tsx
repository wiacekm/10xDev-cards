/**
 * StatisticsCards - Grid of 4 stat cards: Total, Due today, Reviewed today, Streak
 */

import { BookOpen, Calendar, CheckCircle, Flame } from "lucide-react";
import { StatCard } from "./StatCard";
import type { StatisticsCardsProps } from "./types";

export function StatisticsCards({ totalCards, dueCount, reviewedToday, streak }: StatisticsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="dashboard-statistics">
      <StatCard
        title="Wszystkie fiszki"
        value={totalCards}
        icon={<BookOpen className="h-4 w-4" />}
        ariaLabel={`Liczba wszystkich fiszek: ${totalCards}`}
        dataTestId="dashboard-stat-total"
      />
      <StatCard
        title="Do nauki dziś"
        value={dueCount}
        icon={<Calendar className="h-4 w-4" />}
        ariaLabel={`Karty do nauki dziś: ${dueCount}`}
        dataTestId="dashboard-stat-due"
      />
      <StatCard
        title="Powtórzone dziś"
        value={reviewedToday}
        icon={<CheckCircle className="h-4 w-4" />}
        ariaLabel={`Powtórzone dziś: ${reviewedToday}`}
        dataTestId="dashboard-stat-reviewed"
      />
      <StatCard
        title="Seria dni"
        value={streak}
        icon={<Flame className="h-4 w-4" />}
        ariaLabel={`Seria dni nauki: ${streak}`}
        dataTestId="dashboard-stat-streak"
      />
    </div>
  );
}
