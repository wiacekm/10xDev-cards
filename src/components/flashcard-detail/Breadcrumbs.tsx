/**
 * Breadcrumbs - Navigation component for flashcard detail view
 *
 * Displays the navigation path: Library > [Front truncated to 50 chars]
 */

import { ChevronRight } from 'lucide-react';
import type { BreadcrumbsProps } from './types';
import { FLASHCARD_DETAIL_CONFIG } from './types';

/**
 * Truncate text to specified length with ellipsis
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}...`;
}

/**
 * Breadcrumbs component for flashcard detail navigation
 */
export function Breadcrumbs({ flashcardFront }: BreadcrumbsProps) {
  const truncatedFront = truncateText(flashcardFront, FLASHCARD_DETAIL_CONFIG.FRONT_TRUNCATE_LENGTH);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
      <a
        href="/app/library"
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        Biblioteka
      </a>
      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      <span className="text-foreground font-medium truncate max-w-[300px]" title={flashcardFront}>
        {truncatedFront}
      </span>
    </nav>
  );
}
