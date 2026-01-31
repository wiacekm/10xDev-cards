import { test, expect } from "@playwright/test";

/**
 * Landing page and public login E2E tests.
 * Covers: landing page load, login CTA, navigation to login, login form visibility and validation.
 */
test.describe("Landing Page", () => {
  test("should load the landing page", async ({ page }) => {
    await page.goto("/");

    // Check if page title is correct
    await expect(page).toHaveTitle(/10xCards/i);
  });

  test("should have login button", async ({ page }) => {
    await page.goto("/");

    // Check if login link exists (Polish: "Zaloguj się", or English "Log in" / "Sign in")
    const loginButton = page.getByRole("link", { name: /zaloguj|log in|sign in/i });
    await expect(loginButton).toBeVisible();
  });

  test("should navigate to login page", async ({ page }) => {
    await page.goto("/");

    // Click login link (Polish: "Zaloguj się")
    const loginButton = page.getByRole("link", { name: /zaloguj|log in|sign in/i });
    await loginButton.click();

    // Check if redirected to login page
    await expect(page).toHaveURL(/\/login/);
  });
});

/**
 * Login page (public) – form display and validation.
 */
test.describe("Login Page", () => {
  test("should display login form", async ({ page }) => {
    await page.goto("/login");

    // Check if form elements are visible (labels: Email, Hasło; button: Zaloguj się)
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/hasło|password/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /zaloguj|log in|sign in/i })).toBeVisible();
  });

  test("should show validation error for empty fields", async ({ page }) => {
    await page.goto("/login");

    // Click login button without filling fields (Polish: "Zaloguj się")
    const loginButton = page.getByRole("button", { name: /zaloguj|log in|sign in/i });
    await loginButton.click();

    // Check for validation messages (adjust selector based on your implementation)
    // This is just an example - adjust based on your actual error handling
    const emailInput = page.getByLabel(/email/i);
    await expect(emailInput).toBeFocused();
  });
});
