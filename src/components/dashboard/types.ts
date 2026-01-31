/**
 * Type definitions for the Dashboard view
 * Includes ViewModels and component props interfaces
 */

import type { ReactNode } from "react";
import type { DeckListItemDTO } from "../../types";

// ============================================================================
// VIEW MODEL TYPES
// ============================================================================

/**
 * Single activity item for the recent activity feed
 * Built from review-logs and/or recently created flashcards when APIs are available
 */
export interface ActivityItemViewModel {
  id: string;
  type: "cards_added" | "session_completed";
  label: string;
  timestamp: string;
}

/**
 * Aggregated view model for the Dashboard
 * dueCount, reviewedToday, streak use placeholders (0) until GET /api/flashcards/due and GET /api/review-logs are implemented
 */
export interface DashboardViewModel {
  dueCount: number;
  totalCards: number;
  reviewedToday: number;
  streak: number;
  recentActivity: ActivityItemViewModel[];
  decks: DeckListItemDTO[];
}

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface DashboardHeroProps {
  dueCount: number;
  userName?: string;
}

export interface QuickActionsProps {
  decks: DeckListItemDTO[];
  /** Disabled when sessions API is not implemented */
  startLearningDisabled?: boolean;
  onStartSession?: (deckId: string) => Promise<void>;
}

export interface StatisticsCardsProps {
  totalCards: number;
  dueCount: number;
  reviewedToday: number;
  streak: number;
}

export interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  ariaLabel: string;
  /** Optional data-testid for E2E tests */
  dataTestId?: string;
}

export interface RecentActivityProps {
  items: ActivityItemViewModel[];
}

export interface ActivityItemProps {
  item: ActivityItemViewModel;
}
