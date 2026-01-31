/**
 * useKeyboardShortcuts – Unit tests
 *
 * Tests Ctrl+S/Cmd+S save and Ctrl+E/Cmd+E toggle, disabled state.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcuts } from "./useKeyboardShortcuts";

describe("useKeyboardShortcuts", () => {
  const onSave = vi.fn();
  const onToggleMode = vi.fn();

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should call onSave when Ctrl+S is pressed", () => {
    renderHook(() => useKeyboardShortcuts({ onSave }));

    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true });
    vi.spyOn(event, "preventDefault");
    document.dispatchEvent(event);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it("should call onSave when Cmd+S is pressed (Mac)", () => {
    renderHook(() => useKeyboardShortcuts({ onSave }));

    const event = new KeyboardEvent("keydown", { key: "s", metaKey: true, bubbles: true });
    document.dispatchEvent(event);

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("should not call onSave when disabled", () => {
    renderHook(() => useKeyboardShortcuts({ onSave, disabled: true }));

    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true });
    document.dispatchEvent(event);

    expect(onSave).not.toHaveBeenCalled();
  });

  it("should not call onSave when Ctrl is not pressed", () => {
    renderHook(() => useKeyboardShortcuts({ onSave }));

    const event = new KeyboardEvent("keydown", { key: "s", bubbles: true });
    document.dispatchEvent(event);

    expect(onSave).not.toHaveBeenCalled();
  });

  it("should call onToggleMode when Ctrl+E is pressed and onToggleMode provided", () => {
    renderHook(() => useKeyboardShortcuts({ onSave, onToggleMode }));

    const event = new KeyboardEvent("keydown", { key: "e", ctrlKey: true, bubbles: true });
    vi.spyOn(event, "preventDefault");
    document.dispatchEvent(event);

    expect(onToggleMode).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it("should not call onToggleMode when onToggleMode is not provided", () => {
    renderHook(() => useKeyboardShortcuts({ onSave }));

    const event = new KeyboardEvent("keydown", { key: "e", ctrlKey: true, bubbles: true });
    document.dispatchEvent(event);

    expect(onToggleMode).not.toHaveBeenCalled();
  });

  it("should remove event listener on unmount", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");

    const { unmount } = renderHook(() => useKeyboardShortcuts({ onSave }));
    expect(addSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

    unmount();
    expect(removeSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
