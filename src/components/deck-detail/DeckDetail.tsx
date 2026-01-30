/**
 * DeckDetail - Main container component for the deck detail view
 *
 * Manages state for the entire view, fetches deck data, and coordinates
 * communication between child components.
 *
 * Renders different content based on deck type:
 * - Manual: AddCardsSection + CurrentCardsSection
 * - Dynamic: FiltersEditorSection
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import type { DeckDetailProps } from "./types";
import { DeckDetailContent } from "./DeckDetailContent";

// Create a client outside of component to avoid recreation on re-renders
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Main deck detail component with QueryClientProvider wrapper
 */
export function DeckDetail({ deckId, initialTags }: DeckDetailProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <DeckDetailContent deckId={deckId} initialTags={initialTags} />
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
