/**
 * Dashboard view components and hooks
 */

export { Dashboard } from "./Dashboard";
export { DashboardHero } from "./DashboardHero";
export { QuickActions } from "./QuickActions";
export { StatisticsCards } from "./StatisticsCards";
export { StatCard } from "./StatCard";
export { RecentActivity } from "./RecentActivity";
export { ActivityItem } from "./ActivityItem";
export { EmptyState } from "./EmptyState";
export { DashboardSkeleton } from "./DashboardSkeleton";

export { useDashboardData, dashboardQueryKeys } from "./hooks";

export type {
  DashboardViewModel,
  ActivityItemViewModel,
  DashboardHeroProps,
  QuickActionsProps,
  StatisticsCardsProps,
  StatCardProps,
  RecentActivityProps,
  ActivityItemProps,
} from "./types";
