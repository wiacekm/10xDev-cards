/**
 * useUnsavedChangesWarning – Unit tests
 *
 * Tests beforeunload, dialog state, confirmLeave, cancelLeave.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

describe("useUnsavedChangesWarning", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should return initial state", () => {
    const { result } = renderHook(() => useUnsavedChangesWarning(false));

    expect(result.current.showDialog).toBe(false);
    expect(result.current.pendingNavigation).toBe(null);
    expect(typeof result.current.confirmLeave).toBe("function");
    expect(typeof result.current.cancelLeave).toBe("function");
    expect(typeof result.current.setShowDialog).toBe("function");
  });

  it("should add beforeunload listener when isDirty is true", () => {
    const addSpy = vi.spyOn(window, "addEventListener");

    renderHook(() => useUnsavedChangesWarning(true));

    expect(addSpy).toHaveBeenCalledWith("beforeunload", expect.any(Function));

    addSpy.mockRestore();
  });

  it("should prevent default on beforeunload when isDirty", () => {
    renderHook(() => useUnsavedChangesWarning(true));

    const event = new Event("beforeunload", { cancelable: true });
    const preventSpy = vi.spyOn(event, "preventDefault");
    Object.defineProperty(event, "returnValue", { writable: true, value: "" });

    window.dispatchEvent(event);

    expect(preventSpy).toHaveBeenCalled();
  });

  it("should not prevent default on beforeunload when not isDirty", () => {
    renderHook(() => useUnsavedChangesWarning(false));

    const event = new Event("beforeunload", { cancelable: true });
    const preventSpy = vi.spyOn(event, "preventDefault");

    window.dispatchEvent(event);

    expect(preventSpy).not.toHaveBeenCalled();
  });

  it("should update showDialog via setShowDialog", () => {
    const { result } = renderHook(() => useUnsavedChangesWarning(false));

    act(() => {
      result.current.setShowDialog(true);
    });

    expect(result.current.showDialog).toBe(true);

    act(() => {
      result.current.setShowDialog(false);
    });

    expect(result.current.showDialog).toBe(false);
  });

  it("should clear pending navigation on cancelLeave", () => {
    const { result } = renderHook(() => useUnsavedChangesWarning(true));

    act(() => {
      result.current.setShowDialog(true);
    });

    act(() => {
      result.current.cancelLeave();
    });

    expect(result.current.showDialog).toBe(false);
    expect(result.current.pendingNavigation).toBe(null);
  });

  it("should close dialog on confirmLeave", () => {
    const { result } = renderHook(() => useUnsavedChangesWarning(false));

    act(() => {
      result.current.setShowDialog(true);
    });

    expect(result.current.showDialog).toBe(true);

    act(() => {
      result.current.confirmLeave();
    });

    expect(result.current.showDialog).toBe(false);
  });
});
