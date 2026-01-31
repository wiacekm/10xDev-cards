/**
 * E2E cleanup helpers.
 * Use these in afterEach hooks to remove test-created data from the database.
 * Requires authenticated page context (cookies from logged-in session).
 * Cleanup is always per-test (afterEach) – no global setup/teardown.
 */

import type { Page } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

/**
 * Delete a deck by ID via API.
 * Uses the page's request context (same cookies as the page).
 */
export async function deleteDeckById(page: Page, deckId: string): Promise<boolean> {
  try {
    const response = await page.request.delete(`${BASE_URL}/api/decks/${deckId}`);
    return response.ok();
  } catch {
    return false;
  }
}

/**
 * Delete the most recently created flashcard(s) via API.
 * Fetches flashcards sorted by created_at desc, then deletes the first N.
 * Use when GEN-07 or similar tests create flashcards and we need to clean up.
 */
export async function deleteNewestFlashcards(page: Page, count = 1): Promise<number> {
  try {
    const listResponse = await page.request.get(
      `${BASE_URL}/api/flashcards?page=1&limit=${count}&sort=created_at:desc`
    );
    if (!listResponse.ok()) return 0;

    const json = (await listResponse.json()) as { data?: { id: string }[] };
    const cards = json?.data ?? [];
    let deleted = 0;
    for (const card of cards) {
      if (card?.id) {
        const delResponse = await page.request.delete(`${BASE_URL}/api/flashcards/${card.id}`);
        if (delResponse.ok()) deleted++;
      }
    }
    return deleted;
  } catch {
    return 0;
  }
}
