/**
 * CountdownTimer - Displays time remaining until limits reset
 * 
 * Formats the countdown as:
 * - "Xh Ym" when more than 1 hour remaining
 * - "Ym Zs" when less than 1 hour remaining
 */

import * as React from 'react';
import { Clock } from 'lucide-react';
import type { CountdownTimerProps } from './types';

/**
 * Format milliseconds into human-readable countdown string
 */
function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Now';

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }

  if (minutes > 0) {
    return `${remainingMinutes}m ${remainingSeconds}s`;
  }

  return `${remainingSeconds}s`;
}

/**
 * CountdownTimer component
 * 
 * @param resetAt - ISO date string for when the countdown ends
 */
export function CountdownTimer({ resetAt }: CountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = React.useState<number>(() => {
    const resetTime = new Date(resetAt).getTime();
    return Math.max(0, resetTime - Date.now());
  });

  React.useEffect(() => {
    const resetTime = new Date(resetAt).getTime();

    const updateTimer = () => {
      const remaining = Math.max(0, resetTime - Date.now());
      setTimeRemaining(remaining);
    };

    // Update immediately
    updateTimer();

    // Update every second
    const intervalId = setInterval(updateTimer, 1000);

    return () => clearInterval(intervalId);
  }, [resetAt]);

  return (
    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Clock className="h-3.5 w-3.5" />
      <span>Resets in {formatCountdown(timeRemaining)}</span>
    </div>
  );
}
