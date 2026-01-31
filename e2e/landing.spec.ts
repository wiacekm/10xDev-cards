import { test, expect } from "@playwright/test";
import { LandingPage } from "./page-objects/LandingPage";
import { LoginPage } from "./page-objects/LoginPage";

/**
 * Landing page and public login E2E tests.
 * Uses LandingPage and LoginPage POs; structure Given/When/Then per .ai/test-plan.md §7.2.
 */

test.describe("Landing Page", () => {
  test("Landing: load page and title", async ({ page }) => {
    // Arrange (Given): –
    // Act (When): navigate to landing
    const landingPage = new LandingPage(page);
    await landingPage.goto();
    await landingPage.waitForLoaded();

    // Assert (Then): page loaded, title correct
    await expect(landingPage.root).toBeVisible();
    await expect(landingPage.heading).toBeVisible();
    await expect(page).toHaveTitle(/10xCards/i);
  });

  test("Landing: login CTA visible", async ({ page }) => {
    // Arrange (Given): –
    // Act (When): navigate to landing
    const landingPage = new LandingPage(page);
    await landingPage.goto();
    await landingPage.waitForLoaded();

    // Assert (Then): login CTA visible (link "Zaloguj się" / "Log in" / "Sign in")
    const loginLink = landingPage.loginCta.getByRole("link", { name: /zaloguj|log in|sign in/i });
    await expect(loginLink).toBeVisible();
  });

  test("Landing: navigate to login on CTA click", async ({ page }) => {
    // Arrange (Given): on landing
    const landingPage = new LandingPage(page);
    await landingPage.goto();
    await landingPage.waitForLoaded();

    // Act (When): click login CTA
    await landingPage.clickLogin();

    // Assert (Then): on login page
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Login Page (public)", () => {
  test("Login page: form visible (email/password mode)", async ({ page }) => {
    // Arrange (Given): navigate to login
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    if (await loginPage.googleButton.isVisible()) {
      test.skip(true, "Email/password form not available when ENABLE_GOOGLE_OAUTH=true");
    }

    // Assert (Then): form elements visible
    await expect(loginPage.heading).toBeVisible();
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
  });

  test("Login page: validation on empty submit", async ({ page }) => {
    // Arrange (Given): navigate to login
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    if (await loginPage.googleButton.isVisible()) {
      test.skip(true, "Email/password form not available when ENABLE_GOOGLE_OAUTH=true");
    }

    // Act (When): submit without filling
    await loginPage.loginButton.click();

    // Assert (Then): focus on first invalid field
    await expect(loginPage.emailInput).toBeFocused();
  });
});
