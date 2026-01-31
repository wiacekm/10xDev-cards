import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { LibraryPage } from "./page-objects/LibraryPage";

/**
 * Library E2E Tests
 *
 * - AUTH-04: unauthenticated user is redirected to login when visiting /app/library.
 * - LIB (E2E): authenticated user sees library page with heading, description, and search bar.
 *   Requires TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test.
 */

base.describe("Library", () => {
  base("AUTH-04 / Library: unauthenticated user is redirected to login", async ({ page }) => {
    // Arrange (Given): unauthenticated user
    // Act (When): visit protected library route
    await page.goto("/app/library");

    // Assert (Then): redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  base("LIB Library – widok zalogowanego użytkownika: nagłówek i wyszukiwarka widoczne", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in with test user
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const libraryPage = new LibraryPage(page);

    // Act (When): navigate to library and wait for content
    await libraryPage.goto();
    await libraryPage.waitForLoaded();

    // Assert (Then): main heading, description, and search bar are visible
    await expect(libraryPage.heading).toBeVisible();
    await expect(libraryPage.heading).toHaveText("Moja Biblioteka");
    await expect(libraryPage.description).toBeVisible();
    await expect(libraryPage.search).toBeVisible();
  });
});
