/**
 * FlashcardDetail – Unit tests
 *
 * Tests wrapper rendering with QueryClientProvider and Toaster.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { FlashcardDetail } from "./FlashcardDetail";

vi.mock("./FlashcardDetailContent", () => ({
  FlashcardDetailContent: ({ flashcardId }: { flashcardId: string }) => (
    <div data-testid="flashcard-detail-content">Content for {flashcardId}</div>
  ),
}));

describe("FlashcardDetail", () => {
  it("should render FlashcardDetailContent with flashcardId", () => {
    renderWithProviders(<FlashcardDetail flashcardId="test-id-123" />);
    expect(screen.getByTestId("flashcard-detail-content")).toBeInTheDocument();
    expect(screen.getByText("Content for test-id-123")).toBeInTheDocument();
  });
});
