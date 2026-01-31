/**
 * useUserLimits - Hook for fetching and managing user limits
 *
 * Currently uses mock data as the /api/users/me/limits endpoint
 * is not yet implemented. Will be updated to use real API when available.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import type { UserLimitsDTO } from "../../../types";
import type { UseUserLimitsReturn } from "../types";
import { LIMITS_REFRESH_INTERVAL } from "../types";

/**
 * Mock data for user limits
 * TODO: Remove when /api/users/me/limits is implemented
 */
function getMockLimits(): UserLimitsDTO {
  const now = new Date();
  const resetAt = new Date(now);
  resetAt.setHours(24, 0, 0, 0); // Reset at midnight

  return {
    date: now.toISOString().split("T")[0],
    tokens: {
      used: 15000,
      limit: 100000,
      remaining: 85000,
    },
    generations: {
      used: 3,
      limit: 20,
      remaining: 17,
    },
    reset_at: resetAt.toISOString(),
  };
}

/**
 * Hook for fetching and managing user daily limits
 *
 * @param refreshInterval - Interval in ms for auto-refresh (default: 60000)
 * @returns User limits state and controls
 */
export function useUserLimits(refreshInterval: number = LIMITS_REFRESH_INTERVAL): UseUserLimitsReturn {
  const [limits, setLimits] = useState<UserLimitsDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch limits from API
   * Currently uses mock data - will be updated when API is ready
   */
  const fetchLimits = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // TODO: Replace with actual API call when endpoint is implemented
      // const response = await fetch('/api/users/me/limits');
      // if (!response.ok) {
      //   if (response.status === 401) {
      //     window.location.href = '/login';
      //     return;
      //   }
      //   throw new Error('Failed to fetch limits');
      // }
      // const data: UserLimitsDTO = await response.json();

      // Simulate network delay for realistic UX
      await new Promise((resolve) => setTimeout(resolve, 300));

      const data = getMockLimits();
      setLimits(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch limits";
      setError(message);
      // eslint-disable-next-line no-console -- log for debugging limits fetch errors
      console.error("Error fetching user limits:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Manual refetch function
   */
  const refetch = useCallback(async () => {
    await fetchLimits();
  }, [fetchLimits]);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchLimits();
  }, [fetchLimits]);

  /**
   * Set up auto-refresh interval
   */
  useEffect(() => {
    if (refreshInterval <= 0) return;

    const intervalId = setInterval(() => {
      fetchLimits();
    }, refreshInterval);

    return () => clearInterval(intervalId);
  }, [fetchLimits, refreshInterval]);

  /**
   * Computed: Check if user is within limits
   */
  const isWithinLimits = useMemo(() => {
    if (!limits) return false;
    return limits.tokens.remaining > 0 && limits.generations.remaining > 0;
  }, [limits]);

  return {
    limits,
    isLoading,
    error,
    refetch,
    isWithinLimits,
  };
}
