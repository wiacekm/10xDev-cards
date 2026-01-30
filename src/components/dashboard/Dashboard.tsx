/**
 * Dashboard - Main container for the Dashboard view
 *
 * Wraps content in QueryClientProvider. Fetches data via useDashboardData,
 * shows skeleton on load, error state with retry, empty state when no cards,
 * and Hero / QuickActions / Statistics / RecentActivity otherwise.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { useDashboardData } from "./hooks";
import { DashboardHero } from "./DashboardHero";
import { QuickActions } from "./QuickActions";
import { StatisticsCards } from "./StatisticsCards";
import { RecentActivity } from "./RecentActivity";
import { EmptyState } from "./EmptyState";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function DashboardContent() {
  const {
    data,
    isLoading,
    error,
    refetch,
    startSession,
    startLearningDisabled,
  } = useDashboardData();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Błąd ładowania</AlertTitle>
        <AlertDescription>
          <div className="flex flex-col gap-3">
            <span>{error.message}</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Spróbuj ponownie
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return null;
  }

  if (data.totalCards === 0) {
    return (
      <div className="space-y-8">
        <DashboardHero dueCount={0} />
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <DashboardHero dueCount={data.dueCount} />
      <QuickActions
        decks={data.decks}
        startLearningDisabled={startLearningDisabled}
        onStartSession={startSession}
      />
      <StatisticsCards
        totalCards={data.totalCards}
        dueCount={data.dueCount}
        reviewedToday={data.reviewedToday}
        streak={data.streak}
      />
      <RecentActivity items={data.recentActivity} />
    </div>
  );
}

export function Dashboard() {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent />
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
