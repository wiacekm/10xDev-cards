/**
 * QuickActions - Generate Cards link and Start Learning section (disabled until sessions API)
 */

import { useState } from "react";
import { Sparkles, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { QuickActionsProps } from "./types";

export function QuickActions({ decks, startLearningDisabled = true, onStartSession }: QuickActionsProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string>("");
  const [isStarting, setIsStarting] = useState(false);

  const selectedDeck = decks.find((d) => d.id === selectedDeckId);
  const canStart = !startLearningDisabled && !!selectedDeckId && !!selectedDeck;

  const handleStart = async () => {
    if (!selectedDeckId || !onStartSession || startLearningDisabled) return;
    setIsStarting(true);
    try {
      await onStartSession(selectedDeckId);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <section aria-labelledby="quick-actions-heading" data-testid="dashboard-quick-actions">
      <h2 id="quick-actions-heading" className="text-lg font-semibold mb-4">
        Szybkie akcje
      </h2>
      <div className="flex flex-wrap items-center gap-4">
        <Button asChild>
          <a href="/app/generate" data-testid="dashboard-generate-button">
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
            Generuj fiszki
          </a>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedDeckId} onValueChange={setSelectedDeckId} disabled={startLearningDisabled}>
            <SelectTrigger
              className="w-[220px]"
              title={startLearningDisabled ? "Dostępne po wdrożeniu API sesji" : undefined}
            >
              <SelectValue placeholder="Wybierz talię" />
            </SelectTrigger>
            <SelectContent>
              {decks.map((deck) => (
                <SelectItem key={deck.id} value={deck.id}>
                  {deck.name}
                  {deck.card_count !== undefined ? ` (${deck.card_count})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="secondary"
            onClick={handleStart}
            disabled={startLearningDisabled || !selectedDeckId || !canStart || isStarting}
            title={startLearningDisabled ? "Dostępne po wdrożeniu API sesji" : undefined}
            data-testid="dashboard-start-learning-button"
          >
            <Play className="mr-2 h-4 w-4" aria-hidden="true" />
            Rozpocznij naukę
          </Button>
        </div>
      </div>
      {startLearningDisabled && (
        <p className="text-muted-foreground text-sm mt-2">
          Rozpoczęcie sesji nauki będzie dostępne po wdrożeniu API sesji.
        </p>
      )}
    </section>
  );
}
