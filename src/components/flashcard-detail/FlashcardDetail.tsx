/**
 * FlashcardDetail - Main container component for the flashcard detail view
 *
 * Wraps the view in QueryClientProvider and Toaster.
 * Initializes React Query and passes the flashcard ID to the content component.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import type { FlashcardDetailProps } from "./types";
import { FlashcardDetailContent } from "./FlashcardDetailContent";

// Create a client outside of component to avoid recreation on re-renders
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry for 404, 403, 401 errors
        if (error instanceof Error && "status" in error) {
          const status = (error as Error & { status: number }).status;
          if ([404, 403, 401].includes(status)) {
            return false;
          }
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Main flashcard detail component with QueryClientProvider wrapper
 */
export function FlashcardDetail({ flashcardId }: FlashcardDetailProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <FlashcardDetailContent flashcardId={flashcardId} />
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
