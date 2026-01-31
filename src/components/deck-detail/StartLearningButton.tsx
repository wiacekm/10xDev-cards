/**
 * StartLearningButton - Button to start a learning session
 *
 * Creates a new session and navigates to the session page.
 * Disabled when there are no cards due for review.
 */

import { useState } from "react";
import { Play, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { StartLearningButtonProps } from "./types";
import { createSession } from "./api";

/**
 * Format due count with proper Polish grammar for button text
 */
function formatDueText(count: number): string {
  if (count === 0) return "Brak kart do nauki";
  if (count === 1) return "Rozpocznij naukę (1 karta)";
  if (count >= 2 && count <= 4) return `Rozpocznij naukę (${count} karty)`;
  return `Rozpocznij naukę (${count} kart)`;
}

/**
 * Button to start learning session
 */
export function StartLearningButton({ deckId, dueCount, disabled }: StartLearningButtonProps) {
  const [isCreating, setIsCreating] = useState(false);

  const isDisabled = disabled || dueCount === 0 || isCreating;

  /**
   * Handle click - create session and navigate
   */
  const handleClick = async () => {
    if (isDisabled) return;

    setIsCreating(true);

    try {
      const response = await createSession(deckId);

      // Navigate to session page
      window.location.href = `/app/session/${response.session_id}`;
    } catch (error) {
      // eslint-disable-next-line no-console -- log for debugging failed session creation
      console.error("Failed to create session:", error);
      toast.error("Nie udało się rozpocząć sesji nauki. Spróbuj ponownie.");
      setIsCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        size="lg"
        onClick={handleClick}
        disabled={isDisabled}
        className="w-full sm:w-auto"
        aria-describedby={dueCount === 0 ? "no-cards-hint" : undefined}
      >
        {isCreating ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
            Tworzenie sesji...
          </>
        ) : (
          <>
            <Play className="mr-2 h-5 w-5" aria-hidden="true" />
            {formatDueText(dueCount)}
          </>
        )}
      </Button>

      {dueCount === 0 && (
        <p id="no-cards-hint" className="text-sm text-muted-foreground">
          Wszystkie karty w tej talii są już powtórzone. Wróć później!
        </p>
      )}
    </div>
  );
}
