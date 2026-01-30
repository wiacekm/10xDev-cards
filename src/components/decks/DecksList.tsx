/**
 * DecksList - Main container component for the decks list view
 *
 * Provides QueryClientProvider wrapper for React Query.
 * Renders the DecksListContent component.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import type { DecksListProps } from "./types";
import { DecksListContent } from "./DecksListContent";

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
 * Main decks list component with QueryClientProvider wrapper
 */
export function DecksList({ initialTags }: DecksListProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <DecksListContent initialTags={initialTags} />
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
