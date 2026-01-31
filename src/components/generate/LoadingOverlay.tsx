/**
 * LoadingOverlay - Full-screen overlay during AI generation
 *
 * Displays a spinner with informational message and blocks
 * user interaction while generation is in progress.
 */

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { LoadingOverlayProps } from "./types";

/**
 * LoadingOverlay component
 *
 * @param message - Optional custom message to display
 */
export function LoadingOverlay({
  message = "Generating flashcards... This usually takes 10-30 seconds.",
}: LoadingOverlayProps) {
  return (
    <div
      data-testid="generate-loading-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-title"
      aria-describedby="loading-description"
    >
      <div className="flex flex-col items-center gap-6 p-8 max-w-md text-center">
        {/* Animated spinner */}
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>

        {/* Title */}
        <h2 id="loading-title" className="text-xl font-semibold">
          AI is working...
        </h2>

        {/* Information alert */}
        <Alert className="bg-muted/50">
          <AlertDescription id="loading-description" className="text-sm">
            {message}
          </AlertDescription>
        </Alert>

        {/* Helpful tips */}
        <p className="text-xs text-muted-foreground">
          Please don&apos;t close this page while generation is in progress.
        </p>
      </div>
    </div>
  );
}
