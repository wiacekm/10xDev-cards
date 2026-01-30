/**
 * ActivityItem - Single item in the recent activity list
 */

import type { ActivityItemProps } from "./types";

function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return "Przed chwilą";
    if (diffMins < 60) return `${diffMins} min temu`;
    if (diffHours < 24) return `${diffHours} godz. temu`;
    if (diffDays < 7) return `${diffDays} dni temu`;
    return date.toLocaleDateString("pl-PL", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  } catch {
    return iso;
  }
}

export function ActivityItem({ item }: ActivityItemProps) {
  return (
    <li className="flex items-center justify-between gap-4 py-2 border-b border-border last:border-0">
      <span className="text-sm">{item.label}</span>
      <span className="text-muted-foreground text-xs shrink-0">
        {formatTimestamp(item.timestamp)}
      </span>
    </li>
  );
}
