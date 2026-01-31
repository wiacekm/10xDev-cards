import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Login page
 */
export class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to login page
   */
  async goto() {
    await super.goto("/login");
  }

  /**
   * Get email input field
   */
  get emailInput() {
    return this.getByLabel(/email/i);
  }

  /**
   * Get password input field (matches "Hasło" or "Password")
   */
  get passwordInput() {
    return this.getByLabel(/hasło|password/i);
  }

  /**
   * Get login button (matches "Zaloguj się", "Log in", "Sign in")
   */
  get loginButton() {
    return this.getByRole("button", { name: /zaloguj|log in|sign in/i });
  }

  /**
   * Get register link (matches "Zarejestruj się" or "Register" / "Sign up")
   */
  get registerLink() {
    return this.getByRole("link", { name: /register|sign up|zarejestruj/i });
  }

  /**
   * Perform login
   */
  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * Check if error message is displayed
   */
  async hasErrorMessage() {
    return await this.page.getByRole("alert").isVisible();
  }

  /**
   * Get error message text
   */
  async getErrorMessage() {
    return await this.page.getByRole("alert").textContent();
  }
}
