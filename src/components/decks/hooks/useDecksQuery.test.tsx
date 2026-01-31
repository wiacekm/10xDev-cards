/**
 * useDecksQuery – Unit tests
 *
 * Tests query key, loading/success/error states. fetchDecks is mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useDecksQuery } from "./useDecksQuery";
import { DEFAULT_DECKS_FILTERS } from "../types";
import type { DeckListItemDTO } from "../types";

vi.mock("../api", () => ({
  fetchDecks: vi.fn(),
}));

import { fetchDecks } from "../api";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

const mockDeck: DeckListItemDTO = {
  id: "d1",
  name: "Test Deck",
  description: null,
  type: "manual",
  card_count: 0,
  is_archived: false,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

describe("useDecksQuery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should call fetchDecks with filters", async () => {
    vi.mocked(fetchDecks).mockResolvedValue({ decks: [] });
    const { result } = renderHook(() => useDecksQuery(DEFAULT_DECKS_FILTERS), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(fetchDecks).toHaveBeenCalledWith(DEFAULT_DECKS_FILTERS);
  });

  it("should return decks data on success", async () => {
    vi.mocked(fetchDecks).mockResolvedValue({ decks: [mockDeck] });
    const { result } = renderHook(() => useDecksQuery(DEFAULT_DECKS_FILTERS), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.data).toEqual([mockDeck]);
    });
    expect(result.current.error).toBeNull();
  });

  it("should return error on failure", async () => {
    const err = new Error("Network error");
    vi.mocked(fetchDecks).mockRejectedValue(err);
    const { result } = renderHook(() => useDecksQuery(DEFAULT_DECKS_FILTERS), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });
    expect(result.current.error).toEqual(err);
  });
});
