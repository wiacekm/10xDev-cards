/**
 * useUnsavedChangesWarning - Hook for handling unsaved changes warning
 *
 * Provides functionality to warn users when they try to leave the page
 * with unsaved changes. Handles beforeunload events and provides
 * dialog state management for in-app navigation.
 */

import { useState, useEffect, useCallback } from "react";
import type { UseUnsavedChangesWarningReturn } from "../types";

/**
 * Hook for managing unsaved changes warning
 *
 * @param isDirty - Whether the form has unsaved changes
 * @returns Object with dialog state and navigation control functions
 */
export function useUnsavedChangesWarning(isDirty: boolean): UseUnsavedChangesWarningReturn {
  const [showDialog, setShowDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  // ========================================================================
  // BROWSER BEFOREUNLOAD HANDLER
  // ========================================================================

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        // Standard way to trigger browser's native confirmation dialog
        e.preventDefault();
        // Chrome requires returnValue to be set
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // ========================================================================
  // IN-APP NAVIGATION HANDLERS
  // ========================================================================

  /**
   * Check if navigation should be blocked and show dialog if needed.
   * Returns true if navigation should proceed, false if blocked.
   */
  const checkBeforeNavigation = useCallback(
    (to: string): boolean => {
      if (isDirty) {
        setPendingNavigation(to);
        setShowDialog(true);
        return false;
      }
      return true;
    },
    [isDirty]
  );

  /**
   * Confirm leaving - proceeds with the pending navigation
   */
  const confirmLeave = useCallback(() => {
    setShowDialog(false);
    if (pendingNavigation) {
      // eslint-disable-next-line react-compiler/react-compiler -- intentional redirect on confirm
      window.location.href = pendingNavigation;
    }
    setPendingNavigation(null);
  }, [pendingNavigation]);

  /**
   * Cancel leaving - closes dialog and clears pending navigation
   */
  const cancelLeave = useCallback(() => {
    setShowDialog(false);
    setPendingNavigation(null);
  }, []);

  // ========================================================================
  // INTERCEPT LINK CLICKS
  // ========================================================================

  useEffect(() => {
    if (!isDirty) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest("a");

      if (!anchor) return;

      const href = anchor.getAttribute("href");

      // Ignore external links, hash links, and javascript: links
      if (
        !href ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("#") ||
        href.startsWith("javascript:")
      ) {
        return;
      }

      // Check if this is an internal navigation
      if (href.startsWith("/")) {
        e.preventDefault();
        if (!checkBeforeNavigation(href)) {
          // Navigation was blocked, dialog is shown
          return;
        }
        // Navigation allowed
        window.location.href = href;
      }
    };

    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [isDirty, checkBeforeNavigation]);

  // ========================================================================
  // RETURN
  // ========================================================================

  return {
    showDialog,
    pendingNavigation,
    confirmLeave,
    cancelLeave,
    setShowDialog,
  };
}
