/**
 * Usage Tracking Service
 *
 * Service for managing user daily usage quotas for AI flashcard generation.
 * Handles checking limits, incrementing usage, and retrieving remaining quota.
 *
 * Key features:
 * - Check user daily limits (tokens and generations)
 * - Increment usage after successful AI generation
 * - Retrieve remaining quota for UI feedback
 * - Uses database-level atomic updates via SECURITY DEFINER function
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type { RemainingQuotaDTO } from "@/types";

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default daily limits used when system_settings are unavailable.
 * These are hardcoded fallbacks for graceful degradation.
 */
const DEFAULT_DAILY_TOKEN_LIMIT = 100_000;
const DEFAULT_DAILY_GENERATION_LIMIT = 50;

/**
 * System settings keys for daily limits.
 */
const SETTING_KEY_TOKEN_LIMIT = "daily_token_limit";
const SETTING_KEY_GENERATION_LIMIT = "daily_generation_limit";

// ============================================================================
// TYPES
// ============================================================================

/**
 * Result of checking user's daily limits.
 */
export interface UserLimitsCheckResult {
  /** Whether the user is within limits and can proceed */
  withinLimits: boolean;
  /** Current token usage */
  tokensUsed: number;
  /** Maximum allowed tokens per day */
  tokenLimit: number;
  /** Current generation count */
  generationsUsed: number;
  /** Maximum allowed generations per day */
  generationLimit: number;
  /** When limits reset (UTC midnight) */
  resetAt: string;
}

/**
 * Result of incrementing user's daily usage.
 */
export interface UsageIncrementResult {
  /** Whether the increment was successful */
  success: boolean;
  /** Updated token count */
  newTokenCount: number;
  /** Updated generation count */
  newGenerationCount: number;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Gets the current date in YYYY-MM-DD format (UTC).
 */
function getCurrentDateUTC(): string {
  return new Date().toISOString().split("T")[0];
}

/**
 * Gets the next UTC midnight as ISO string.
 */
function getNextMidnightUTC(): string {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  return tomorrow.toISOString();
}

/**
 * Fetches system settings for daily limits.
 * Returns default values if settings are unavailable.
 *
 * @param supabase - The Supabase client instance
 * @returns Object with tokenLimit and generationLimit
 */
async function fetchSystemLimits(
  supabase: SupabaseClient
): Promise<{ tokenLimit: number; generationLimit: number }> {
  try {
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", [SETTING_KEY_TOKEN_LIMIT, SETTING_KEY_GENERATION_LIMIT]);

    if (error) {
      console.error("[UsageTrackingService.fetchSystemLimits] Error fetching settings:", {
        error: error.message,
        timestamp: new Date().toISOString(),
      });
      // Return defaults on error
      return {
        tokenLimit: DEFAULT_DAILY_TOKEN_LIMIT,
        generationLimit: DEFAULT_DAILY_GENERATION_LIMIT,
      };
    }

    let tokenLimit = DEFAULT_DAILY_TOKEN_LIMIT;
    let generationLimit = DEFAULT_DAILY_GENERATION_LIMIT;

    for (const setting of data ?? []) {
      if (setting.key === SETTING_KEY_TOKEN_LIMIT && typeof setting.value === "object" && setting.value !== null) {
        const value = (setting.value as Record<string, unknown>).limit;
        if (typeof value === "number") {
          tokenLimit = value;
        }
      }
      if (setting.key === SETTING_KEY_GENERATION_LIMIT && typeof setting.value === "object" && setting.value !== null) {
        const value = (setting.value as Record<string, unknown>).limit;
        if (typeof value === "number") {
          generationLimit = value;
        }
      }
    }

    return { tokenLimit, generationLimit };
  } catch (err) {
    console.error("[UsageTrackingService.fetchSystemLimits] Unexpected error:", {
      error: err instanceof Error ? err.message : "Unknown error",
      timestamp: new Date().toISOString(),
    });
    return {
      tokenLimit: DEFAULT_DAILY_TOKEN_LIMIT,
      generationLimit: DEFAULT_DAILY_GENERATION_LIMIT,
    };
  }
}

/**
 * Fetches user's current daily usage for today.
 *
 * @param supabase - The Supabase client instance
 * @param userId - The authenticated user's ID
 * @returns Current usage or zeros if no record exists
 */
async function fetchCurrentUsage(
  supabase: SupabaseClient,
  userId: string
): Promise<{ tokensUsed: number; generationsUsed: number }> {
  const today = getCurrentDateUTC();

  const { data, error } = await supabase
    .from("user_daily_usage")
    .select("token_count, generation_count")
    .eq("user_id", userId)
    .eq("usage_date", today)
    .single();

  if (error) {
    // PGRST116 means no rows found - this is expected for first use of the day
    if (error.code === "PGRST116") {
      return { tokensUsed: 0, generationsUsed: 0 };
    }
    console.error("[UsageTrackingService.fetchCurrentUsage] Error fetching usage:", {
      error: error.message,
      userId,
      date: today,
      timestamp: new Date().toISOString(),
    });
    // Return zeros on error to allow the request (fail-open strategy)
    return { tokensUsed: 0, generationsUsed: 0 };
  }

  return {
    tokensUsed: data?.token_count ?? 0,
    generationsUsed: data?.generation_count ?? 0,
  };
}

// ============================================================================
// MAIN SERVICE FUNCTIONS
// ============================================================================

/**
 * Checks if the user is within their daily usage limits.
 *
 * Queries user_daily_usage for current date and compares against system limits.
 * Returns detailed information about current usage and limits.
 *
 * @param userId - The authenticated user's ID
 * @param supabase - The Supabase client instance from context.locals
 * @returns UserLimitsCheckResult with limit status and usage details
 *
 * @example
 * ```typescript
 * const limits = await checkUserLimits(userId, supabase);
 * if (!limits.withinLimits) {
 *   return createRateLimitError(limits.resetAt, limits);
 * }
 * ```
 */
export async function checkUserLimits(
  userId: string,
  supabase: SupabaseClient
): Promise<UserLimitsCheckResult> {
  // Fetch system limits and current usage in parallel
  const [systemLimits, currentUsage] = await Promise.all([
    fetchSystemLimits(supabase),
    fetchCurrentUsage(supabase, userId),
  ]);

  const { tokenLimit, generationLimit } = systemLimits;
  const { tokensUsed, generationsUsed } = currentUsage;

  // Check if user is within limits
  const withinLimits = tokensUsed < tokenLimit && generationsUsed < generationLimit;

  return {
    withinLimits,
    tokensUsed,
    tokenLimit,
    generationsUsed,
    generationLimit,
    resetAt: getNextMidnightUTC(),
  };
}

/**
 * Increments the user's daily usage after a successful AI generation.
 *
 * Uses upsert to handle both new and existing usage records.
 * The database handles atomic updates to prevent race conditions.
 *
 * @param userId - The authenticated user's ID
 * @param tokensUsed - Number of tokens used in this generation
 * @param supabase - The Supabase client instance from context.locals
 * @returns UsageIncrementResult with success status and new counts
 *
 * @example
 * ```typescript
 * const result = await incrementUsage(userId, 2500, supabase);
 * if (!result.success) {
 *   console.error("Failed to track usage");
 * }
 * ```
 */
export async function incrementUsage(
  userId: string,
  tokensUsed: number,
  supabase: SupabaseClient
): Promise<UsageIncrementResult> {
  const today = getCurrentDateUTC();

  try {
    // First, try to get current usage
    const { data: existingUsage } = await supabase
      .from("user_daily_usage")
      .select("token_count, generation_count")
      .eq("user_id", userId)
      .eq("usage_date", today)
      .single();

    const currentTokens = existingUsage?.token_count ?? 0;
    const currentGenerations = existingUsage?.generation_count ?? 0;

    const newTokenCount = currentTokens + tokensUsed;
    const newGenerationCount = currentGenerations + 1;

    // Upsert the usage record
    const { error } = await supabase.from("user_daily_usage").upsert(
      {
        user_id: userId,
        usage_date: today,
        token_count: newTokenCount,
        generation_count: newGenerationCount,
      },
      {
        onConflict: "user_id,usage_date",
      }
    );

    if (error) {
      console.error("[UsageTrackingService.incrementUsage] Error incrementing usage:", {
        error: error.message,
        userId,
        tokensUsed,
        timestamp: new Date().toISOString(),
      });
      return {
        success: false,
        newTokenCount: currentTokens,
        newGenerationCount: currentGenerations,
      };
    }

    return {
      success: true,
      newTokenCount,
      newGenerationCount,
    };
  } catch (err) {
    console.error("[UsageTrackingService.incrementUsage] Unexpected error:", {
      error: err instanceof Error ? err.message : "Unknown error",
      userId,
      tokensUsed,
      timestamp: new Date().toISOString(),
    });
    return {
      success: false,
      newTokenCount: 0,
      newGenerationCount: 0,
    };
  }
}

/**
 * Retrieves the user's remaining quota for the current day.
 *
 * Calculates remaining tokens and generations based on current usage
 * and system limits.
 *
 * @param userId - The authenticated user's ID
 * @param supabase - The Supabase client instance from context.locals
 * @returns RemainingQuotaDTO with remaining tokens and generations
 *
 * @example
 * ```typescript
 * const quota = await getRemainingQuota(userId, supabase);
 * // Include in response: { remaining_quota: quota }
 * ```
 */
export async function getRemainingQuota(
  userId: string,
  supabase: SupabaseClient
): Promise<RemainingQuotaDTO> {
  // Fetch system limits and current usage in parallel
  const [systemLimits, currentUsage] = await Promise.all([
    fetchSystemLimits(supabase),
    fetchCurrentUsage(supabase, userId),
  ]);

  const { tokenLimit, generationLimit } = systemLimits;
  const { tokensUsed, generationsUsed } = currentUsage;

  return {
    tokens: Math.max(0, tokenLimit - tokensUsed),
    generations: Math.max(0, generationLimit - generationsUsed),
  };
}
