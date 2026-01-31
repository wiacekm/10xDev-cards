import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { DecksPage } from "./page-objects/DecksPage";
import { DeckDetailPage } from "./page-objects/DeckDetailPage";
import { waitForToast } from "./lib/wait-helpers";
import { deleteDeckById } from "./lib/cleanup";

/**
 * Decks page E2E tests
 *
 * - Unauthenticated redirect: no auth required (always runnable).
 * - DECK-07: requires test user in DB and TEST_USER_EMAIL / TEST_USER_PASSWORD in .env.test
 *   (skipped when not set).
 *
 * Cleanup: afterEach deletes created deck (DECK-06).
 */

let lastCreatedDeckId: string | null = null;

base.describe("Decks", () => {
  base.afterEach(async ({ page }) => {
    if (lastCreatedDeckId) {
      await deleteDeckById(page, lastCreatedDeckId);
    }
    lastCreatedDeckId = null;
  });
  base("unauthenticated user is redirected to login when visiting /app/decks", async ({ page }) => {
    // Arrange (Given): unauthenticated user
    // Act (When): visit protected decks route
    await page.goto("/app/decks");

    // Assert (Then): redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  base(
    "DECK-07 Decks – widok strony talii: heading, przycisk Utwórz talię, empty state lub siatka",
    async ({ page }) => {
      base.skip(
        !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
        "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
      );

      // Arrange (Given): log in with test user
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
      await page.waitForURL(/\/(app\/dashboard|app)/);

      const decksPage = new DecksPage(page);

      // Act (When): navigate to decks and wait for content
      await decksPage.goto();
      await decksPage.waitForLoaded();

      // Assert (Then): URL is decks page
      await expect(page).toHaveURL(/\/app\/decks/);

      // Assert: heading and create button are visible
      await expect(decksPage.heading).toBeVisible();
      await expect(decksPage.createButton).toBeVisible();
      await expect(decksPage.createButton).toHaveText(/Utwórz talię/);

      // Assert: either empty state or grid is visible (not both at once; content depends on user data)
      const emptyVisible = await decksPage.emptyState.isVisible();
      const gridVisible = await decksPage.grid.isVisible();
      expect(emptyVisible || gridVisible).toBe(true);
    }
  );

  base("DECK-06 Decks – create manual deck, open detail, add cards", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in and go to decks
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const decksPage = new DecksPage(page);
    await decksPage.goto();
    await decksPage.waitForLoaded();

    // Act (When): create new manual deck
    const deckName = `E2E DECK-06 ${Date.now()}`;
    await decksPage.createButton.click();
    await decksPage.deckDialogName.fill(deckName);
    await decksPage.deckDialogSubmit.click();

    await waitForToast(page, 10_000);
    await expect(page.locator("[data-sonner-toast]")).toContainText(/utworzona/i);

    // Navigate to the new deck (click deck card by name)
    const deckCardButton = decksPage.getDeckCardByName(deckName);
    await deckCardButton.click();
    await page.waitForURL(/\/app\/decks\/[0-9a-f-]+/i);
    const deckId = page.url().match(/\/app\/decks\/([0-9a-f-]+)/i)?.[1];
    expect(deckId).toBeDefined();

    lastCreatedDeckId = deckId!; // Mark for cleanup (afterEach deletes deck)

    const deckDetailPage = new DeckDetailPage(page, deckId!);
    await deckDetailPage.waitForLoaded();

    // Search for cards (min 2 chars) – use a short query that may return results
    await deckDetailPage.searchCardsToAdd("a ");
    const checkboxVisible = await deckDetailPage.firstSearchResultCheckbox
      .waitFor({ state: "visible", timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    base.skip(!checkboxVisible, "No search results – user may have no flashcards; add test data to run DECK-06");

    await deckDetailPage.firstSearchResultCheckbox.check();
    await deckDetailPage.addSelectedButton.click();

    // Assert (Then): success toast
    await expect(page.locator("[data-sonner-toast]").first()).toContainText(/dodano|fiszk/i);
  });
});
