import { test, expect } from "@playwright/test";
import { LoginPage } from "./page-objects/LoginPage";
import { RegisterPage } from "./page-objects/RegisterPage";

/**
 * Register page E2E tests.
 * Prerequisite: ENABLE_GOOGLE_OAUTH=false so /register is available (otherwise redirects to /login).
 */

test.describe("Register Page", () => {
  test("AUTH – register view: displays registration form when page is available", async ({ page }) => {
    // Arrange
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    // When OAuth is enabled, register redirects to login – skip in that environment
    if (page.url().includes("/login")) {
      test.skip(true, "Register page not available when ENABLE_GOOGLE_OAUTH=true");
    }

    // Assert: full register view is visible (page container, heading, form elements)
    await expect(registerPage.pageContainer).toBeVisible();
    await expect(registerPage.heading).toBeVisible();
    await expect(registerPage.heading).toHaveText("Zarejestruj się");
    await expect(registerPage.emailInput).toBeVisible();
    await expect(registerPage.passwordInput).toBeVisible();
    await expect(registerPage.confirmInput).toBeVisible();
    await expect(registerPage.submitButton).toBeVisible();
    await expect(registerPage.loginLink).toBeVisible();
  });

  test("AUTH – register view: navigate from login to register", async ({ page }) => {
    // Arrange
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Act
    await loginPage.registerLink.click();

    // When OAuth is enabled, /register redirects back to /login – skip
    if (page.url().includes("/login")) {
      test.skip(true, "Register page not available when ENABLE_GOOGLE_OAUTH=true");
    }

    // Assert
    await expect(page).toHaveURL(/\/register/);
    const registerPage = new RegisterPage(page);
    await expect(registerPage.heading).toBeVisible();
    await expect(registerPage.heading).toHaveText("Zarejestruj się");
  });
});
