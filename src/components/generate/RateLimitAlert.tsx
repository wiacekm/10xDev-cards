/**
 * RateLimitAlert - Alert component for rate limit exceeded state
 *
 * Displays when user has exceeded their daily limits with countdown to reset.
 */

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CountdownTimer } from "./CountdownTimer";

interface RateLimitAlertProps {
  resetAt: string;
  type: "tokens" | "generations" | "both";
}

/**
 * Get appropriate message based on limit type
 */
function getLimitMessage(type: RateLimitAlertProps["type"]): string {
  switch (type) {
    case "tokens":
      return "You have used all your daily tokens.";
    case "generations":
      return "You have reached your daily generation limit.";
    case "both":
      return "You have reached your daily usage limits.";
    default:
      return "You have reached your daily limit.";
  }
}

/**
 * RateLimitAlert component
 *
 * @param resetAt - ISO date string when limits reset
 * @param type - Which limit was exceeded
 */
export function RateLimitAlert({ resetAt, type }: RateLimitAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Daily Limit Reached</AlertTitle>
      <AlertDescription className="mt-2 space-y-2">
        <p>{getLimitMessage(type)}</p>
        <div className="text-sm">
          Your limits will reset in: <CountdownTimer resetAt={resetAt} />
        </div>
        <p className="text-xs opacity-80">
          Come back tomorrow to generate more flashcards, or upgrade your plan for higher limits.
        </p>
      </AlertDescription>
    </Alert>
  );
}
