import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { DecksPage } from "./page-objects/DecksPage";

/**
 * Decks page E2E tests
 *
 * - Unauthenticated redirect: no auth required (always runnable).
 * - DECK-07: requires test user in DB and TEST_USER_EMAIL / TEST_USER_PASSWORD in .env.test
 *   (skipped when not set).
 */

base.describe("Decks", () => {
  base("unauthenticated user is redirected to login when visiting /app/decks", async ({ page }) => {
    // Arrange (Given): unauthenticated user
    // Act (When): visit protected decks route
    await page.goto("/app/decks");

    // Assert (Then): redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  base("DECK-07 Decks – widok strony talii: heading, przycisk Utwórz talię, empty state lub siatka", async ({
    page,
  }) => {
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
  });
});
