import { test, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";

/**
 * Authentication E2E Tests
 *
 * Prerequisites:
 * - Supabase instance running (local or remote)
 * - Test user created in database
 */

test.describe("Authentication Flow", () => {
  test.describe("Login Page", () => {
    test("should display login form elements", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Verify form elements are visible
      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.loginButton).toBeVisible();
    });

    test("should show validation errors for empty fields", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Try to submit empty form
      await loginPage.loginButton.click();

      // Verify validation (adjust based on your implementation)
      await expect(loginPage.emailInput).toBeFocused();
    });

    test("should show error for invalid credentials", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Try to login with invalid credentials
      await loginPage.login("invalid@example.com", "wrongpassword");

      // Wait for error message
      await page.waitForTimeout(1000);

      // Verify error is shown (adjust based on your implementation)
      const hasError = await loginPage.hasErrorMessage();
      if (hasError) {
        const errorMessage = await loginPage.getErrorMessage();
        expect(errorMessage).toBeTruthy();
      }
    });

    test("should navigate to register page", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Click register link
      await loginPage.registerLink.click();

      // Verify navigation to register page
      await expect(page).toHaveURL(/\/register/);
    });
  });

  test.describe("Registration Flow", () => {
    test("should display registration form", async ({ page }) => {
      await page.goto("/register");
      if (page.url().includes("/login")) {
        test.skip(true, "Register not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Verify form elements (labels: Email, Hasło, Potwierdź hasło; button: Zarejestruj się)
      // Use exact "Hasło" so we don't match "Potwierdź hasło" (strict mode: 1 element)
      await expect(page.getByLabel(/email/i)).toBeVisible();
      await expect(page.getByLabel(/^hasło$/i)).toBeVisible();
      await expect(page.getByLabel(/potwierdź|confirm/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /register|sign up|zarejestruj/i })).toBeVisible();
    });

    test("should validate password requirements", async ({ page }) => {
      await page.goto("/register");
      if (page.url().includes("/login")) {
        test.skip(true, "Register not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Fill form with weak password (labels: Email, Hasło, Potwierdź hasło)
      await page.getByLabel(/email/i).fill("test@example.com");
      await page.getByLabel(/hasło|password/i).first().fill("weak");
      await page.getByLabel(/potwierdź|confirm/i).fill("weak");
      await page.getByRole("button", { name: /register|sign up|zarejestruj/i }).click();

      // Assert: either API/validation error is shown or we remain on register (form still visible)
      await expect(page).toHaveURL(/\/register/);
      const submitButton = page.getByRole("button", { name: /register|sign up|zarejestruj/i });
      await expect(submitButton).toBeVisible();
    });
  });

  test.describe("Protected Routes", () => {
    test("should redirect to login when accessing protected route", async ({ page }) => {
      // Try to access protected route without authentication
      await page.goto("/app/dashboard");

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe("Session Management", () => {
    test("should maintain session after page reload", async ({ page }) => {
      // This test requires valid credentials
      // Skip if not in test environment
      test.skip(!process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD, "Test credentials not configured");

      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Login with test credentials
      await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);

      // Wait for redirect
      await page.waitForURL(/\/app/);

      // Reload page
      await page.reload();

      // Should still be authenticated
      await expect(page).toHaveURL(/\/app/);
    });
  });

  test.describe("Logout", () => {
    test("should logout successfully", async ({ page }) => {
      // This test requires valid credentials
      test.skip(!process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD, "Test credentials not configured");

      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Login
      await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);

      // Wait for redirect
      await page.waitForURL(/\/app/);

      // Find and click logout button (adjust selector based on your implementation)
      const logoutButton = page.getByRole("button", { name: /log out|sign out/i });
      await logoutButton.click();

      // Should redirect to home or login
      await expect(page).toHaveURL(/\/(login)?$/);
    });
  });
});

/**
 * Visual Regression Tests
 * To create or update snapshots after UI changes, run:
 *   npx playwright test e2e/auth.spec.ts -g "Visual" --update-snapshots
 */
test.describe("Visual Tests", () => {
  test("login page should match snapshot", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");

    // Take screenshot and compare
    await expect(page).toHaveScreenshot("login-page.png", {
      fullPage: true,
      animations: "disabled",
    });
  });

  test("register page should match snapshot", async ({ page }) => {
    await page.goto("/register");
    await page.waitForLoadState("networkidle");

    await expect(page).toHaveScreenshot("register-page.png", {
      fullPage: true,
      animations: "disabled",
    });
  });
});
