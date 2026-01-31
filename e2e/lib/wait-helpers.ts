import { Page } from "@playwright/test";

/**
 * E2E wait helpers. Use these instead of waitForTimeout for stable, condition-based waits.
 */

/**
 * Wait for a toast/notification to appear (e.g. success or error message).
 * Supports Sonner ([data-sonner-toast]) and generic role="alert" toasts.
 * @param page Playwright page
 * @param timeoutMs Max wait in ms (default 5000)
 */
export async function waitForToast(page: Page, timeoutMs = 5000): Promise<void> {
  const toastLocator = page.locator('[data-sonner-toast], [role="alert"]').first();
  await toastLocator.waitFor({ state: "visible", timeout: timeoutMs });
}

/**
 * Wait for URL to match a pattern (e.g. redirect after login).
 * Wrapper around page.waitForURL for consistent timeout and usage.
 * @param page Playwright page
 * @param urlOrRegExp URL string, RegExp, or (url: URL) => boolean
 * @param timeoutMs Max wait in ms (default 10000)
 */
export async function waitForRedirect(
  page: Page,
  urlOrRegExp: string | RegExp | ((url: URL) => boolean),
  timeoutMs = 10000
): Promise<void> {
  await page.waitForURL(urlOrRegExp, { timeout: timeoutMs });
}
