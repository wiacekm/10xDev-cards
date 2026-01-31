import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { DashboardPage } from "./page-objects/DashboardPage";

/**
 * Dashboard E2E Tests
 *
 * - Redirect test: no auth required (always runnable).
 * - DASH-01: requires test user in DB and ENABLE_GOOGLE_OAUTH=false in .env.test
 *   (skipped when TEST_USER_EMAIL / TEST_USER_PASSWORD not set).
 */

base.describe("Dashboard", () => {
  base("AUTH-04 / Dashboard: unauthenticated user is redirected to login", async ({ page }) => {
    // Arrange (Given): unauthenticated user
    // Act (When): visit protected dashboard route
    await page.goto("/app/dashboard");

    // Assert (Then): redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  base("DASH-01 Dashboard – widok zalogowanego użytkownika: heading i quick actions widoczne", async ({ page }) => {
    // Skip when test credentials not configured (avoids fixture running before skip)
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in with test user
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const dashboardPage = new DashboardPage(page);

    // Act (When): ensure dashboard content is loaded
    await dashboardPage.waitForLoaded();

    // Assert (Then): main heading and quick actions section are visible
    await expect(dashboardPage.heading).toBeVisible();
    await expect(dashboardPage.quickActions).toBeVisible();
    await expect(dashboardPage.generateButton).toBeVisible();
  });

  base("DASH-02 Dashboard – empty state: welcome message and CTA when user has no cards", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in with test user (ideally one with no flashcards)
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const dashboardPage = new DashboardPage(page);
    await dashboardPage.goto();
    await dashboardPage.waitForLoaded();

    // Act (When): check if empty state is visible (user has no cards)
    const emptyVisible = await dashboardPage.emptyState.isVisible();
    base.skip(!emptyVisible, "Empty state not shown – user may have cards; use a test user with no flashcards");

    // Assert (Then): empty state shows welcome message and Generate CTA
    await expect(dashboardPage.emptyState).toContainText(/Witaj! Wygeneruj pierwsze fiszki/);
    await expect(dashboardPage.emptyStateCta).toBeVisible();
    await expect(dashboardPage.emptyStateCta).toHaveText(/Generuj fiszki/);
  });
});
