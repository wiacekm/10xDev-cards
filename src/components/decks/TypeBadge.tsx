/**
 * TypeBadge - Badge component displaying deck type (Manual/Dynamic)
 */

import { Badge } from "@/components/ui/badge";
import type { TypeBadgeProps } from "./types";
import { DECK_TYPE_BADGE_CONFIG } from "./types";

/**
 * Badge displaying deck type with appropriate styling
 */
export function TypeBadge({ type }: TypeBadgeProps) {
  const config = DECK_TYPE_BADGE_CONFIG[type];

  return (
    <Badge variant={config.variant} className={config.className}>
      {config.label}
    </Badge>
  );
}
