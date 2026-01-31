/**
 * EmptyState - Component displayed when no decks are found
 */

import { Layers, Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EmptyStateProps } from "./types";

/**
 * Empty state configuration for different variants
 */
const EMPTY_STATE_CONFIG = {
  "no-decks": {
    icon: Layers,
    title: "Brak talii",
    description: "Nie masz jeszcze żadnych talii. Utwórz swoją pierwszą talię, aby rozpocząć naukę.",
    showCTA: true,
    ctaLabel: "Utwórz pierwszą talię",
  },
  "no-results": {
    icon: Search,
    title: "Nie znaleziono talii",
    description: "Brak talii pasujących do wybranych filtrów. Spróbuj zmienić kryteria wyszukiwania.",
    showCTA: false,
    ctaLabel: "",
  },
};

/**
 * Empty state display for decks list
 */
export function EmptyState({ variant, onCreateClick }: EmptyStateProps) {
  const config = EMPTY_STATE_CONFIG[variant];
  const Icon = config.icon;

  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
      role="status"
      aria-label={config.title}
      data-testid="decks-empty-state"
    >
      <div className="rounded-full bg-muted p-4 mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{config.title}</h3>
      <p className="text-muted-foreground max-w-md mb-6">{config.description}</p>
      {config.showCTA && onCreateClick && (
        <Button onClick={onCreateClick} className="gap-2" data-testid="decks-empty-state-cta">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {config.ctaLabel}
        </Button>
      )}
    </div>
  );
}
