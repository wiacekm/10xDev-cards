import { test as base, expect } from "@playwright/test";
import { LandingPage } from "./page-objects/LandingPage";
import { LoginPage } from "./page-objects/LoginPage";
import { DashboardPage } from "./page-objects/DashboardPage";
import { GeneratePage } from "./page-objects/GeneratePage";
import { LibraryPage } from "./page-objects/LibraryPage";
import { deleteNewestFlashcards } from "./lib/cleanup";

/**
 * Cold Start E2E Test (Flow 3.1 from .ai/ui-plan.md)
 *
 * Full flow for first-time user:
 * Landing → Login → Dashboard → Generate → Review → Save → Library
 *
 * Requires: ENABLE_GOOGLE_OAUTH=false, TEST_USER_EMAIL, TEST_USER_PASSWORD
 * Cleanup: afterEach deletes created flashcards.
 */

let didCreateFlashcards = false;

base.describe("Cold Start Flow 3.1", () => {
  base.afterEach(async ({ page }) => {
    if (didCreateFlashcards) {
      await deleteNewestFlashcards(page, 1);
    }
    didCreateFlashcards = false;
  });

  base("Cold start: Landing → Login → Dashboard → Generate → Save → Library", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // 1. Landing Page
    const landingPage = new LandingPage(page);
    await landingPage.goto();
    await landingPage.waitForLoaded();
    await expect(landingPage.heading).toBeVisible();

    // 2. Navigate to Login
    await landingPage.clickLogin();
    await expect(page).toHaveURL(/\/login/);

    // 3. Login (email/password – skip if OAuth only)
    const loginPage = new LoginPage(page);
    if (await loginPage.googleButton.isVisible()) {
      base.skip(true, "Cold start requires ENABLE_GOOGLE_OAUTH=false for email login");
    }
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    // 4. Dashboard (ensure we're on dashboard for generate button)
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.goto();
    await dashboardPage.waitForLoaded();
    await expect(dashboardPage.heading).toBeVisible();
    await expect(dashboardPage.generateButton).toBeVisible();

    // 5. Navigate to Generate
    await dashboardPage.generateButton.click();
    await expect(page).toHaveURL(/\/app\/generate/);

    // 6. Generate flashcards
    const generatePage = new GeneratePage(page);
    await generatePage.waitForFormLoaded();
    await generatePage.fillMinimalValidText();
    await generatePage.submitButton.click();

    // 7. Wait for review section (AI may take 10–60s)
    await page.getByTestId("generate-review-section").waitFor({ state: "visible", timeout: 60_000 });

    // 8. Select first card and save
    await page.getByRole("checkbox", { name: /Select card 1/i }).check();
    await generatePage.saveSelectedButton.click();

    // 9. Assert: toast or redirect to Library
    const toast = page.locator("[data-sonner-toast]").first();
    const gotToast = await toast
      .waitFor({ state: "visible", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    const gotRedirect = await page
      .waitForURL(/\/app\/library/, { timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    expect(gotToast || gotRedirect).toBe(true);

    // 10. Library – verify we arrived
    const libraryPage = new LibraryPage(page);
    await libraryPage.waitForLoaded();
    await expect(libraryPage.heading).toBeVisible();

    didCreateFlashcards = true;
  });
});
