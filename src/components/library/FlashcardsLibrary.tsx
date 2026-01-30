/**
 * FlashcardsLibrary - Main container component for the flashcards library view
 *
 * Manages state for filters, pagination, and selection.
 * Integrates React Query for data fetching and provides the QueryClientProvider.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Toaster } from 'sonner';
import type { FlashcardsLibraryProps } from './types';
import { FlashcardsLibraryContent } from './FlashcardsLibraryContent';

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
 * Main library component with QueryClientProvider wrapper
 */
export function FlashcardsLibrary({ initialTags, initialDecks }: FlashcardsLibraryProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <FlashcardsLibraryContent initialTags={initialTags} initialDecks={initialDecks} />
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
