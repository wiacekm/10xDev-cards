/**
 * DeckDetailHeader - Header component for deck detail view
 *
 * Contains breadcrumb navigation, deck name with edit button, and type badge.
 */

import { Pencil, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TypeBadge } from "@/components/decks/TypeBadge";
import type { DeckDetailHeaderProps } from "./types";

/**
 * Header component with breadcrumb, title, and type badge
 */
export function DeckDetailHeader({ deck, onEditClick }: DeckDetailHeaderProps) {
  return (
    <header className="border-b pb-6">
      {/* Breadcrumb navigation */}
      <nav className="flex items-center text-sm text-muted-foreground mb-4" aria-label="Breadcrumb">
        <a
          href="/app/decks"
          className="hover:text-foreground hover:underline transition-colors"
        >
          Talie
        </a>
        <ChevronRight className="h-4 w-4 mx-2 flex-shrink-0" aria-hidden="true" />
        <span className="text-foreground font-medium truncate" aria-current="page">
          {deck.name}
        </span>
      </nav>

      {/* Title section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold truncate">{deck.name}</h1>
          <TypeBadge type={deck.type} />
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onEditClick}
          className="flex-shrink-0 self-start sm:self-auto"
          aria-label="Edytuj talię"
        >
          <Pencil className="h-4 w-4 mr-2" aria-hidden="true" />
          Edytuj
        </Button>
      </div>

      {/* Description */}
      {deck.description && (
        <p className="text-muted-foreground mt-3 max-w-2xl">{deck.description}</p>
      )}
    </header>
  );
}
