import { test as base, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { GeneratePage } from "./page-objects/GeneratePage";

/**
 * Generate Page E2E Tests
 *
 * Simple scenarios for /app/generate:
 * - AUTH-04: unauthenticated redirect
 * - GEN-UI-01: authenticated user sees form and limits
 * - GEN-UI-02: form validation - submit disabled when text too short
 *
 * Uses Given/When/Then (Arrange/Act/Assert) structure.
 */

base.describe("Generate Page", () => {
  base("AUTH-04 / Generate: unauthenticated user is redirected to login", async ({ page }) => {
    // Arrange (Given): unauthenticated user
    // Act (When): visit protected generate route
    await page.goto("/app/generate");

    // Assert (Then): redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  base("GEN-UI-01 Generate page – authenticated user sees form, heading and limits widget", async ({ page }) => {
    // Skip when test credentials not configured
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in with test user
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const generatePage = new GeneratePage(page);

    // Act (When): navigate to generate page and wait for form to load
    await generatePage.goto();
    await generatePage.waitForFormLoaded();

    // Assert (Then): main heading, form elements, and limits widget are visible
    await expect(generatePage.heading).toBeVisible();
    await expect(generatePage.heading).toHaveText("Generate Flashcards");
    await expect(generatePage.sourceTextInput).toBeVisible();
    await expect(generatePage.languageSelect).toBeVisible();
    await expect(generatePage.countSlider).toBeVisible();
    await expect(generatePage.submitButton).toBeVisible();
    await expect(generatePage.limitsWidget).toBeVisible();
  });

  base("GEN-UI-02 Generate page – submit button disabled when source text too short", async ({ page }) => {
    // Skip when test credentials not configured
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in and navigate to generate page
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const generatePage = new GeneratePage(page);
    await generatePage.goto();
    await generatePage.waitForFormLoaded();

    // Act (When): type text shorter than minimum 100 characters
    await generatePage.fillSourceText("Short text");

    // Assert (Then): submit button is disabled (form validation)
    await expect(generatePage.submitButton).toBeDisabled();
  });

  base("GEN-UI-03 Generate page – submit button enabled when source text meets minimum", async ({ page }) => {
    // Skip when test credentials not configured
    base.skip(
      !process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD,
      "Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test to run"
    );

    // Arrange (Given): log in and navigate to generate page
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
    await page.waitForURL(/\/(app\/dashboard|app)/);

    const generatePage = new GeneratePage(page);
    await generatePage.goto();
    await generatePage.waitForFormLoaded();

    // Act (When): type at least 100 characters (minimum required)
    await generatePage.fillMinimalValidText();

    // Assert (Then): submit button is enabled (form validation passes)
    await expect(generatePage.submitButton).toBeEnabled();
  });
});
