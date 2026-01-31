import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Generate Flashcards page (/app/generate).
 * Represents the entire generation flow: Form, Limits Widget, Loading Overlay, Review Section.
 * Connects multiple components: GenerationForm, LimitsWidget, GeneratedCardsReview, BatchActionBar.
 */
export class GeneratePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to generate page (requires authenticated session). */
  async goto() {
    await super.goto("/app/generate");
  }

  /** Root page container. */
  get root() {
    return this.getByTestId("generate-page");
  }

  /** Main heading "Generate Flashcards". */
  get heading() {
    return this.getByTestId("generate-heading");
  }

  /** Description text under heading. */
  get description() {
    return this.getByTestId("generate-description");
  }

  /** Source text textarea. */
  get sourceTextInput() {
    return this.getByTestId("generate-source-text");
  }

  /** Language select trigger. */
  get languageSelect() {
    return this.getByTestId("generate-language-select");
  }

  /** Card count slider. */
  get countSlider() {
    return this.getByTestId("generate-count-slider");
  }

  /** Generate submit button. */
  get submitButton() {
    return this.getByTestId("generate-submit-button");
  }

  /** Limits widget (sidebar). */
  get limitsWidget() {
    return this.getByTestId("generate-limits-widget");
  }

  /** Loading overlay (visible during generation). */
  get loadingOverlay() {
    return this.getByTestId("generate-loading-overlay");
  }

  /** Review section (visible after generation). */
  get reviewSection() {
    return this.getByTestId("generate-review-section");
  }

  /** Review section heading. */
  get reviewHeading() {
    return this.getByTestId("generate-review-heading");
  }

  /** Batch action bar (select all, save, cancel). */
  get batchActionBar() {
    return this.getByTestId("generate-batch-action-bar");
  }

  /** Save selected button. */
  get saveSelectedButton() {
    return this.getByTestId("generate-save-selected-button");
  }

  /** Cancel button. */
  get cancelButton() {
    return this.getByTestId("generate-cancel-button");
  }

  /** Get card item by index (0-based). */
  getCardItem(index: number) {
    return this.getByTestId(`generate-card-item-${index}`);
  }

  /** Wait for generate page form to be loaded (idle state). */
  async waitForFormLoaded() {
    await this.root.waitFor({ state: "visible" });
    await this.heading.waitFor({ state: "visible" });
    await this.sourceTextInput.waitFor({ state: "visible" });
  }

  /** Fill source text and optionally submit. Min 100 chars for valid form. */
  async fillSourceText(text: string) {
    await this.sourceTextInput.fill(text);
  }

  /** Type minimum valid text (100 chars) for testing. */
  async fillMinimalValidText() {
    const minText = "a".repeat(100);
    await this.fillSourceText(minText);
  }
}
