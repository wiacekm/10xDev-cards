import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Flashcard Detail (/app/library/:id).
 * Represents the flashcard detail view with edit form (front, back, tags) and action buttons.
 */
export class FlashcardDetailPage extends BasePage {
  constructor(page: Page, flashcardId: string) {
    super(page);
    this.flashcardId = flashcardId;
  }

  private readonly flashcardId: string;

  /** Navigate to flashcard detail (requires authenticated session). */
  async goto() {
    await super.goto(`/app/library/${this.flashcardId}`);
  }

  /** Front (question) textarea - label "Przód (pytanie)" */
  get frontInput() {
    return this.page.getByLabel(/Przód.*pytanie/i);
  }

  /** Back (answer) textarea - label "Tył (odpowiedź)" */
  get backInput() {
    return this.page.getByLabel(/Tył.*odpowiedź/i);
  }

  /** Save button */
  get saveButton() {
    return this.page.getByRole("button", { name: /Zapisz/i });
  }

  /** Delete button */
  get deleteButton() {
    return this.page.getByRole("button", { name: /Usuń/i });
  }

  /** Wait for detail page to load (form visible). */
  async waitForLoaded() {
    await this.frontInput.waitFor({ state: "visible", timeout: 15_000 });
  }

  /** Edit front content. */
  async editFront(text: string) {
    await this.frontInput.fill(text);
  }

  /** Append text to front content (for edit test without losing existing content). */
  async appendToFront(suffix: string) {
    const current = await this.frontInput.inputValue();
    await this.frontInput.fill(current + suffix);
  }

  /** Append text to back content. */
  async appendToBack(suffix: string) {
    const current = await this.backInput.inputValue();
    await this.backInput.fill(current + suffix);
  }
}
