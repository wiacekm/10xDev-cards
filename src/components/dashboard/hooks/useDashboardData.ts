/**
 * useDashboardData - Fetches and aggregates dashboard data
 *
 * Uses GET /api/flashcards (total) and GET /api/decks.
 * dueCount, reviewedToday, streak, recentActivity use placeholders (0 / []) until
 * GET /api/flashcards/due, GET /api/review-logs, and POST /api/sessions are implemented.
 */

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import type { DashboardViewModel } from "../types";
import { fetchFlashcardsTotal, fetchDecks } from "../api";

export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  flashcardsTotal: () => [...dashboardQueryKeys.all, "flashcardsTotal"] as const,
  decks: () => [...dashboardQueryKeys.all, "decks"] as const,
};

export function useDashboardData(): {
  data: DashboardViewModel | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Start learning session - disabled when POST /api/sessions is not implemented */
  startSession: (deckId: string) => Promise<void>;
  /** True when sessions API is not implemented (Start Learning section should be disabled) */
  startLearningDisabled: boolean;
} {
  const flashcardsTotalQuery = useQuery({
    queryKey: dashboardQueryKeys.flashcardsTotal(),
    queryFn: fetchFlashcardsTotal,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const decksQuery = useQuery({
    queryKey: dashboardQueryKeys.decks(),
    queryFn: async () => {
      const res = await fetchDecks();
      return res.decks;
    },
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const isLoading =
    flashcardsTotalQuery.isLoading || decksQuery.isLoading;
  const error = flashcardsTotalQuery.error ?? decksQuery.error;
  const err = error instanceof Error ? error : error ? new Error(String(error)) : null;

  const refetch = useCallback(() => {
    flashcardsTotalQuery.refetch();
    decksQuery.refetch();
  }, [flashcardsTotalQuery, decksQuery]);

  const data: DashboardViewModel | null =
    flashcardsTotalQuery.data !== undefined && decksQuery.data !== undefined
      ? {
          totalCards: flashcardsTotalQuery.data,
          dueCount: 0, // GET /api/flashcards/due not implemented
          reviewedToday: 0, // GET /api/review-logs not implemented
          streak: 0, // not in API
          recentActivity: [], // GET /api/review-logs not implemented
          decks: decksQuery.data,
        }
      : null;

  const startSession = useCallback(async (_deckId: string) => {
    // POST /api/sessions not implemented - no-op; UI disables the button
    return;
  }, []);

  return {
    data: data ?? null,
    isLoading,
    error: err,
    refetch,
    startSession,
    startLearningDisabled: true, // POST /api/sessions not implemented
  };
}
