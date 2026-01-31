/**
 * RecentActivity - List of recent activity items (empty until review-logs API)
 */

import { ActivityItem } from "./ActivityItem";
import type { RecentActivityProps } from "./types";

export function RecentActivity({ items }: RecentActivityProps) {
  if (items.length === 0) {
    return (
      <section aria-labelledby="recent-activity-heading">
        <h2 id="recent-activity-heading" className="text-lg font-semibold mb-4">
          Ostatnia aktywność
        </h2>
        <p className="text-muted-foreground text-sm">
          Brak ostatniej aktywności. Lista będzie dostępna po wdrożeniu API powtórek.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="recent-activity-heading" data-testid="dashboard-recent-activity">
      <h2 id="recent-activity-heading" className="text-lg font-semibold mb-4">
        Ostatnia aktywność
      </h2>
      <ul className="divide-y divide-border rounded-md border">
        {items.map((item) => (
          <ActivityItem key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
