import { test as base, expect } from "@playwright/test";
import { LoginPage } from "../page-objects/LoginPage";

/**
 * Test credentials – should match your test database (e.g. .env.test: TEST_USER_EMAIL, TEST_USER_PASSWORD).
 * Prefer env vars in specs so CI and local can use different credentials.
 */
export const TEST_USER = {
  email: "test@example.com",
  password: "TestPassword123!",
};

/**
 * Extended test fixture with authentication helpers.
 * Use `authenticatedPage` in tests that need a logged-in user to avoid repeating LoginPage + login + waitForURL.
 * Example: test("DASH-01 ...", async ({ page, authenticatedPage }) => { ... }).
 * See .ai/test-plan.md §7.2 (Izolacja i równoległość).
 */
export const test = base.extend<{
  loginPage: LoginPage;
  authenticatedPage: undefined;
}>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  authenticatedPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await page.waitForURL(/\/(app\/dashboard|app)/);
    await use(undefined);
  },
});

export { expect };
