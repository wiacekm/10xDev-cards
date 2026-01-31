/**
 * useFlashcardSelection – Unit tests
 *
 * Tests toggleSelection, selectAll, deselectAll, clearSelection, isAllOnPageSelected, selectedCount.
 */

import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFlashcardSelection } from "./useFlashcardSelection";
import type { FlashcardsFilterState } from "../types";

const baseFilters: FlashcardsFilterState = {
  q: "",
  tags: [],
  deck_id: null,
  state: "all",
  archived: false,
  sort: "created_at:desc",
  page: 1,
};

describe("useFlashcardSelection", () => {
  it("should start with empty selection", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllOnPageSelected).toBe(false);
  });

  it("should toggle selection for a single id", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    act(() => {
      result.current.toggleSelection("id-1");
    });
    expect(result.current.selectedIds.has("id-1")).toBe(true);
    expect(result.current.selectedCount).toBe(1);
    act(() => {
      result.current.toggleSelection("id-1");
    });
    expect(result.current.selectedIds.has("id-1")).toBe(false);
    expect(result.current.selectedCount).toBe(0);
  });

  it("should select all when selectAll is called", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    act(() => {
      result.current.selectAll(["id-1", "id-2"]);
    });
    expect(result.current.selectedIds.size).toBe(2);
    expect(result.current.isAllOnPageSelected).toBe(true);
    expect(result.current.selectedCount).toBe(2);
  });

  it("should deselect all when deselectAll is called", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    act(() => {
      result.current.selectAll(["id-1", "id-2"]);
    });
    act(() => {
      result.current.deselectAll();
    });
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
  });

  it("should clear selection when clearSelection is called", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1"])
    );
    act(() => {
      result.current.toggleSelection("id-1");
    });
    act(() => {
      result.current.clearSelection();
    });
    expect(result.current.selectedIds.size).toBe(0);
  });

  it("should report isAllOnPageSelected true when all current page ids are selected", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    act(() => {
      result.current.selectAll(["id-1", "id-2"]);
    });
    expect(result.current.isAllOnPageSelected).toBe(true);
  });

  it("should report isAllOnPageSelected false when only some are selected", () => {
    const { result } = renderHook(() =>
      useFlashcardSelection(baseFilters, ["id-1", "id-2"])
    );
    act(() => {
      result.current.toggleSelection("id-1");
    });
    expect(result.current.isAllOnPageSelected).toBe(false);
  });
});
