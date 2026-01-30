import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/LoginPage';

/**
 * Test credentials - should match your test database
 */
export const TEST_USER = {
  email: 'test@example.com',
  password: 'TestPassword123!',
};

/**
 * Extended test fixture with authentication helpers
 */
export const test = base.extend<{
  loginPage: LoginPage;
  authenticatedPage: void;
}>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  authenticatedPage: async ({ page }, use) => {
    // Perform login before each test that uses this fixture
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    
    // Wait for redirect to dashboard or home
    await page.waitForURL(/\/(app\/dashboard|app)/);
    
    await use();
  },
});

export { expect };
