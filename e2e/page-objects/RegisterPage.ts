import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Register page (/register).
 * Represents the full register view: card, heading, form (email, password, confirm, submit), and links.
 */
export class RegisterPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to register page
   */
  async goto() {
    await super.goto("/register");
  }

  /** Page container (visible when register is available, i.e. ENABLE_GOOGLE_OAUTH=false) */
  get pageContainer() {
    return this.getByTestId("register-page");
  }

  /** Heading "Zarejestruj się" */
  get heading() {
    return this.getByTestId("register-heading");
  }

  /** Email input */
  get emailInput() {
    return this.getByTestId("register-email");
  }

  /** Password input */
  get passwordInput() {
    return this.getByTestId("register-password");
  }

  /** Confirm password input */
  get confirmInput() {
    return this.getByTestId("register-confirm");
  }

  /** Submit button ("Zarejestruj się") */
  get submitButton() {
    return this.getByTestId("register-submit");
  }

  /** Link to login page */
  get loginLink() {
    return this.getByTestId("register-login-link");
  }

  /** Success state container (after successful registration) */
  get successContainer() {
    return this.getByTestId("register-success");
  }

  /** "Wróć do logowania" button in success state */
  get backToLoginButton() {
    return this.getByTestId("register-back-to-login");
  }

  /**
   * Fill registration form (does not submit)
   */
  async fillForm(email: string, password: string, confirmPassword: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.confirmInput.fill(confirmPassword);
  }

  /**
   * Submit the registration form
   */
  async submit() {
    await this.submitButton.click();
  }

  /**
   * Fill form and submit
   */
  async register(email: string, password: string, confirmPassword: string) {
    await this.fillForm(email, password, confirmPassword);
    await this.submit();
  }

  /**
   * Check if an error toast/alert is visible (e.g. validation or API error)
   */
  async hasErrorMessage(): Promise<boolean> {
    const alert = this.page.getByRole("alert");
    return alert.isVisible();
  }

  /**
   * Get visible error message text (toast or alert)
   */
  async getErrorMessage(): Promise<string> {
    const alert = this.page.getByRole("alert");
    return (await alert.textContent()) ?? "";
  }
}
