import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Login page (/login).
 * Represents the full login view: heading, form (email/password or Google OAuth), links.
 * Uses data-testid when email/password form is present (ENABLE_GOOGLE_OAUTH=false).
 */
export class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to login page */
  async goto() {
    await super.goto("/login");
  }

  /** Root login container */
  get root() {
    return this.getByTestId("login-page");
  }

  /** Page heading */
  get heading() {
    return this.getByTestId("login-heading");
  }

  /** Email input (present when email/password login is enabled) */
  get emailInput() {
    return this.getByTestId("login-email");
  }

  /** Password input */
  get passwordInput() {
    return this.getByTestId("login-password");
  }

  /** Submit button ("Zaloguj się") */
  get loginButton() {
    return this.getByTestId("login-submit");
  }

  /** Register link ("Zarejestruj się") */
  get registerLink() {
    return this.getByTestId("login-register-link");
  }

  /** Google OAuth button (present when ENABLE_GOOGLE_OAUTH=true) */
  get googleButton() {
    return this.getByTestId("login-google-button");
  }

  /** Perform email/password login */
  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * Locator for error toast/alert (Sonner uses [data-sonner-toast], others may use role="alert").
   */
  get errorMessageLocator() {
    return this.page.locator('[data-sonner-toast], [role="alert"]').first();
  }

  /**
   * Check if error message is displayed (toast or alert).
   */
  async hasErrorMessage() {
    return await this.errorMessageLocator.isVisible();
  }

  /**
   * Get error message text from toast or alert.
   */
  async getErrorMessage() {
    return (await this.errorMessageLocator.textContent()) ?? "";
  }
}
