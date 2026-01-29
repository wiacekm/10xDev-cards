/**
 * LimitsWidget - Displays user's daily usage limits
 * 
 * Shows progress bars for tokens and generations usage,
 * countdown timer until reset, and manual refresh button.
 */

import * as React from 'react';
import { RefreshCw, Zap, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CountdownTimer } from './CountdownTimer';
import type { LimitsWidgetProps } from './types';

/**
 * Format large numbers with K suffix
 */
function formatNumber(num: number): string {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
}

/**
 * Calculate percentage used
 */
function calculatePercentage(used: number, limit: number): number {
  if (limit === 0) return 100;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * Get progress bar color based on percentage
 */
function getProgressColor(percentage: number): string {
  if (percentage >= 90) return 'bg-destructive';
  if (percentage >= 75) return 'bg-yellow-500';
  return '';
}

/**
 * Loading skeleton for the widget
 */
function LimitsWidgetSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-24" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-2 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-2 w-full" />
        </div>
        <Skeleton className="h-4 w-32" />
      </CardContent>
    </Card>
  );
}

/**
 * LimitsWidget component
 * 
 * @param limits - Current user limits data
 * @param isLoading - Whether limits are being loaded
 * @param onRefresh - Callback to refresh limits
 */
export function LimitsWidget({ limits, isLoading, onRefresh }: LimitsWidgetProps) {
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  /**
   * Handle manual refresh
   */
  const handleRefresh = React.useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefresh]);

  if (isLoading && !limits) {
    return <LimitsWidgetSkeleton />;
  }

  if (!limits) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Daily Limits</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Unable to load limits. Please try again.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="mt-2"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const tokensPercentage = calculatePercentage(limits.tokens.used, limits.tokens.limit);
  const generationsPercentage = calculatePercentage(
    limits.generations.used,
    limits.generations.limit
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Daily Limits</CardTitle>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh limits"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Tokens usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <span>Tokens</span>
            </div>
            <span className="text-muted-foreground">
              {formatNumber(limits.tokens.used)} / {formatNumber(limits.tokens.limit)}
            </span>
          </div>
          <Progress
            value={tokensPercentage}
            className="h-2"
            aria-label={`${tokensPercentage}% of token limit used`}
          />
        </div>

        {/* Generations usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-muted-foreground" />
              <span>Generations</span>
            </div>
            <span className="text-muted-foreground">
              {limits.generations.used} / {limits.generations.limit}
            </span>
          </div>
          <Progress
            value={generationsPercentage}
            className="h-2"
            aria-label={`${generationsPercentage}% of generation limit used`}
          />
        </div>

        {/* Countdown timer */}
        <div className="pt-2 border-t">
          <CountdownTimer resetAt={limits.reset_at} />
        </div>

        {/* Warning if near limits */}
        {(tokensPercentage >= 90 || generationsPercentage >= 90) && (
          <div className="text-xs text-destructive">
            You are approaching your daily limit.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
