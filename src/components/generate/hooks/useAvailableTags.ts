/**
 * useAvailableTags - Hook for fetching active tags
 *
 * Fetches the list of active tags from the API for use in
 * tag selection during flashcard generation and editing.
 */

import { useState, useEffect, useCallback } from "react";
import type { TagDTO, TagsListResponseDTO } from "../../../types";
import type { UseAvailableTagsReturn } from "../types";

/**
 * Hook for fetching available (active) tags
 *
 * @returns Tags list state and loading status
 */
export function useAvailableTags(): UseAvailableTagsReturn {
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch active tags from API
   */
  const fetchTags = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/tags?is_active=true");

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        throw new Error("Failed to fetch tags");
      }

      const data: TagsListResponseDTO = await response.json();
      setTags(data.tags);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch tags";
      setError(message);
      // eslint-disable-next-line no-console -- log for debugging tag fetch errors
      console.error("Error fetching tags:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  return {
    tags,
    isLoading,
    error,
  };
}
