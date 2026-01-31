import { test, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { RegisterPage } from "./page-objects/RegisterPage";

/**
 * Authentication E2E Tests
 * Prerequisites: Supabase instance running, test user in DB when using TEST_USER_EMAIL/PASSWORD.
 * Scenario IDs per .ai/test-plan.md §5.1 and §7.2.
 */

test.describe("Authentication Flow", () => {
  test.describe("Login Page", () => {
    test("Login page: display form elements (email/password mode)", async ({ page }) => {
      // Arrange (Given): navigate to login
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      if (await loginPage.googleButton.isVisible()) {
        test.skip(true, "Email/password form not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Assert (Then): form elements visible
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

      // Act (When): submit empty form
      await loginPage.loginButton.click();

      // Assert (Then): validation (e.g. focus on first invalid field)
      await expect(loginPage.emailInput).toBeFocused();
    });

    test("Login page: error shown for invalid credentials", async ({ page }) => {
      // Arrange (Given): navigate to login
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      if (await loginPage.googleButton.isVisible()) {
        test.skip(true, "Email/password form not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Act (When): submit invalid credentials
      await loginPage.login("invalid@example.com", "wrongpassword");

      // Assert (Then): error toast or error text appears (Sonner: [data-sonner-toast], or role=alert, or error text)
      const toastOrAlert = page.locator('[data-sonner-toast], [role="alert"]').first();
      const errorText = page.getByText(/błąd logowania|invalid|error|credentials|hasło|password/i);
      await expect(toastOrAlert.or(errorText)).toBeVisible({ timeout: 15_000 });
    });

    test("Login page: navigate to register", async ({ page }) => {
      // Arrange (Given): navigate to login
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      if (await loginPage.googleButton.isVisible()) {
        test.skip(true, "Email/password form not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Act (When): click register link
      await loginPage.registerLink.click();

      // Assert (Then): on register page
      await expect(page).toHaveURL(/\/register/);
    });
  });

  test.describe("Registration Flow", () => {
    test("AUTH – register view: display registration form", async ({ page }) => {
      // Arrange (Given): navigate to register
      const registerPage = new RegisterPage(page);
      await registerPage.goto();
      if (page.url().includes("/login")) {
        test.skip(true, "Register not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Assert (Then): form elements visible
      await expect(registerPage.emailInput).toBeVisible();
      await expect(registerPage.passwordInput).toBeVisible();
      await expect(registerPage.confirmInput).toBeVisible();
      await expect(registerPage.submitButton).toBeVisible();
      await expect(registerPage.loginLink).toBeVisible();
    });

    test("AUTH-07 Register: weak password validation", async ({ page }) => {
      // Arrange (Given): navigate to register
      const registerPage = new RegisterPage(page);
      await registerPage.goto();
      if (page.url().includes("/login")) {
        test.skip(true, "Register not available when ENABLE_GOOGLE_OAUTH=true");
      }

      // Act (When): fill form with weak password and submit
      await registerPage.fillForm("test@example.com", "weak", "weak");
      await registerPage.submit();

      // Assert (Then): remain on register, form still visible
      await expect(page).toHaveURL(/\/register/);
      await expect(registerPage.submitButton).toBeVisible();
    });
  });

  test.describe("Protected Routes", () => {
    test("AUTH-04 Protected route (dashboard): unauthenticated user redirected to login", async ({ page }) => {
      // Arrange (Given): unauthenticated user
      // Act (When): visit protected route
      await page.goto("/app/dashboard");

      // Assert (Then): redirected to login
      await expect(page).toHaveURL(/\/login/);
    });

    test("AUTH-04 Protected route (profile): unauthenticated user redirected to login", async ({ page }) => {
      await page.goto("/app/profile");
      await expect(page).toHaveURL(/\/login/);
    });

    test("AUTH-04 Protected route (usage): unauthenticated user redirected to login", async ({ page }) => {
      await page.goto("/app/usage");
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe("Session Management", () => {
    test("Session: persists after reload", async ({ page }) => {
      test.skip(!process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD, "Test credentials not configured");

      // Arrange (Given): log in
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
      await page.waitForURL(/\/app/);

      // Act (When): reload
      await page.reload();

      // Assert (Then): still authenticated
      await expect(page).toHaveURL(/\/app/);
    });
  });

  test.describe("Logout", () => {
    test("AUTH-06 Logout: user redirected after logout", async ({ page }) => {
      test.skip(!process.env.TEST_USER_EMAIL || !process.env.TEST_USER_PASSWORD, "Test credentials not configured");

      // Arrange (Given): log in
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
      await page.waitForURL(/\/app/);

      // Act (When): click logout
      const logoutButton = page.getByRole("button", { name: /log out|sign out|wyloguj/i });
      await logoutButton.click();

      // Assert (Then): redirect to home or login
      await expect(page).toHaveURL(/\/(login)?$/);
    });
  });
});

/**
 * Visual Regression Tests
 * Platform-specific snapshots: darwin (local) and linux (CI).
 * To update darwin snapshots: npx playwright test e2e/auth.spec.ts -g "Visual" --update-snapshots
 * To update linux snapshots: run in CI or Linux Docker, then copy from test-results artifacts.
 */
test.describe("Visual Tests", () => {
  test("login page should match snapshot", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await page.waitForLoadState("networkidle");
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
