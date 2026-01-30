/**
 * Deck Detail View - Public exports
 *
 * This module exports all components needed for the deck detail view.
 */

// Main component
export { DeckDetail } from "./DeckDetail";

// Header and stats components
export { DeckDetailHeader } from "./DeckDetailHeader";
export { DeckStatsCards } from "./DeckStatsCards";
export { StartLearningButton } from "./StartLearningButton";

// Manual deck components
export { ManualDeckContent } from "./ManualDeckContent";
export { AddCardsSection } from "./AddCardsSection";
export { SearchResultItem } from "./SearchResultItem";
export { CurrentCardsSection } from "./CurrentCardsSection";
export { CurrentCardsTable } from "./CurrentCardsTable";
export { RemoveCardConfirmDialog } from "./RemoveCardConfirmDialog";

// Dynamic deck components
export { DynamicDeckContent } from "./DynamicDeckContent";
export { FiltersEditorSection } from "./FiltersEditorSection";

// Dialog components
export { EditDeckDialog } from "./EditDeckDialog";

// Types
export type * from "./types";
