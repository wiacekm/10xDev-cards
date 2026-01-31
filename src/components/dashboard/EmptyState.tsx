/**
 * EmptyState - Shown when user has no flashcards (totalCards === 0)
 * Encourages generating first cards.
 */

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center" data-testid="dashboard-empty-state">
      <div className="rounded-full bg-muted p-4 mb-4">
        <Sparkles className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-semibold mb-2">Witaj! Wygeneruj pierwsze fiszki, aby rozpocząć.</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Nie masz jeszcze żadnych fiszek. Użyj generowania z AI, aby szybko stworzyć zestaw kart do nauki.
      </p>
      <Button asChild>
        <a href="/app/generate" data-testid="dashboard-empty-state-cta">
          <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
          Generuj fiszki
        </a>
      </Button>
    </div>
  );
}
