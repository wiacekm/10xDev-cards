import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDecksFilters } from "./useDecksFilters";
import { DEFAULT_DECKS_FILTERS } from "../types";

describe("useDecksFilters", () => {
  it("returns default filters initially", () => {
    const { result } = renderHook(() => useDecksFilters());
    expect(result.current.filters).toEqual(DEFAULT_DECKS_FILTERS);
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("updates filters when updateFilters is called", () => {
    const { result } = renderHook(() => useDecksFilters());
    act(() => {
      result.current.updateFilters({ type: "manual" });
    });
    expect(result.current.filters.type).toBe("manual");
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("resets filters when resetFilters is called", () => {
    const { result } = renderHook(() => useDecksFilters());
    act(() => {
      result.current.updateFilters({ type: "dynamic" });
    });
    act(() => {
      result.current.resetFilters();
    });
    expect(result.current.filters).toEqual(DEFAULT_DECKS_FILTERS);
  });
});
