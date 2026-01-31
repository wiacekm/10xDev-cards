import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { LibraryPage } from "./page-objects/LibraryPage";
import { FlashcardDetailPage } from "./page-objects/FlashcardDetailPage";
import { waitForToast } from "./lib/wait-helpers";

/**
 * Library E2E Tests
 *
 * - AUTH-04: unauthenticated user is redirected to login when visiting /app/library.
 * - LIB (E2E): authenticated user sees library page with heading, description, and search bar.
 * - LIB-09: search and open flashcard detail
 * - Library batch: select cards, bulk delete
 * - Flashcard detail edit: edit front/back, save
 *
 * Requires TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test.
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

  base("LIB-09 Library – search and open flashcard detail", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in and go to library
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const libraryPage = new LibraryPage(page);
    await libraryPage.goto();
    await libraryPage.waitForLoaded();

    // Skip if library is empty (no table rows)
    const firstRow = libraryPage.getTableRows().first();
    await base.step("Ensure table has at least one row", async () => {
      await expect(firstRow).toBeVisible({ timeout: 10_000 });
    });

    // Act (When): click first row to open flashcard detail
    await firstRow.click();

    // Assert (Then): URL is /app/library/:id (UUID)
    await expect(page).toHaveURL(/\/app\/library\/[0-9a-f-]{36}/i);
  });

  base("Library batch – select cards, bulk delete", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange: log in and go to library
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const libraryPage = new LibraryPage(page);
    await libraryPage.goto();
    await libraryPage.waitForLoaded();
    await libraryPage.waitForTable();

    // Need at least 2 rows for batch delete
    const checkboxes = page.getByRole("checkbox", { name: /Zaznacz fiszkę/i });
    const count = await checkboxes.count();
    base.skip(count < 2, "Library batch test requires at least 2 flashcards; add test data");

    // Act: select first 2 cards
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();

    // Batch bar appears
    await expect(libraryPage.batchBar).toBeVisible();

    // Click "Usuń zaznaczone" (bulk delete)
    await page.getByRole("button", { name: /Usuń zaznaczone/i }).click();

    // Confirm in dialog
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: /^Usuń$/i })
      .click();

    // Assert: success toast
    await waitForToast(page, 10_000);
    await expect(page.locator("[data-sonner-toast]")).toContainText(/usunięt|fiszk|delet/i);
  });

  base("Flashcard detail edit – edit front, save, toast", async ({ page }) => {
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange: log in and go to library
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const libraryPage = new LibraryPage(page);
    await libraryPage.goto();
    await libraryPage.waitForLoaded();

    // Need at least 1 row
    const firstRow = libraryPage.getTableRows().first();
    await base.step("Ensure table has at least one row", async () => {
      await expect(firstRow).toBeVisible({ timeout: 10_000 });
    });

    // Click first row to open detail
    await firstRow.click();
    await expect(page).toHaveURL(/\/app\/library\/[0-9a-f-]{36}/i);
    const match = page.url().match(/\/app\/library\/([0-9a-f-]{36})/i);
    const flashcardId = match![1];

    const detailPage = new FlashcardDetailPage(page, flashcardId);
    await detailPage.waitForLoaded();

    // Act: append unique suffix to front (to make a change)
    const suffix = ` [E2E-edit-${Date.now()}]`;
    await detailPage.appendToFront(suffix);
    await detailPage.saveButton.click();

    // Assert: success toast
    await waitForToast(page, 10_000);
    await expect(page.locator("[data-sonner-toast]")).toContainText(/zapisano|zaktualizowano|updated|saved/i);
  });
});
