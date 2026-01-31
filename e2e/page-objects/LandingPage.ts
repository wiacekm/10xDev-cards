import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Landing page (/).
 * Represents the full landing view: hero, CTA, features section, footer.
 */
export class LandingPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to landing page */
  async goto() {
    await super.goto("/");
  }

  /** Root landing container */
  get root() {
    return this.getByTestId("landing-page");
  }

  /** Hero section (header with headline and CTA) */
  get hero() {
    return this.getByTestId("landing-hero");
  }

  /** Main heading (e.g. "Generuj fiszki z AI w sekundach") */
  get heading() {
    return this.getByTestId("landing-heading");
  }

  /** Description text under heading */
  get description() {
    return this.getByTestId("landing-description");
  }

  /** Login CTA (link/button to /login) */
  get loginCta() {
    return this.getByTestId("landing-login-cta");
  }

  /** Features section */
  get features() {
    return this.getByTestId("landing-features");
  }

  /** Footer */
  get footer() {
    return this.getByTestId("landing-footer");
  }

  /** Wait for landing page to be loaded */
  async waitForLoaded() {
    await this.root.waitFor({ state: "visible" });
    await this.heading.waitFor({ state: "visible" });
  }

  /** Click login CTA (navigates to /login) */
  async clickLogin() {
    const link = this.loginCta.getByRole("link", { name: /zaloguj|log in|sign in/i });
    await link.click();
  }
}
