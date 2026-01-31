import { Page, Locator } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Decks (/app/decks).
 * Represents the whole decks view: header (title, create button, filters), grid or empty state,
 * create/edit/delete dialogs.
 */
export class DecksPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to decks (requires authenticated session). */
  async goto() {
    await super.goto("/app/decks");
  }

  /** Root decks container (main content area). */
  get root() {
    return this.getByTestId("decks-page");
  }

  /** Heading section (contains "Moje Talie" title). */
  get heading() {
    return this.getByTestId("decks-heading");
  }

  /** "Utwórz talię" create deck button. */
  get createButton() {
    return this.getByTestId("decks-create-button");
  }

  /** Decks grid (list of deck cards). */
  get grid() {
    return this.getByTestId("decks-grid");
  }

  /** Empty state container (no decks or no results). */
  get emptyState() {
    return this.getByTestId("decks-empty-state");
  }

  /** Empty state CTA button ("Utwórz pierwszą talię"). */
  get emptyStateCta() {
    return this.getByTestId("decks-empty-state-cta");
  }

  /** Loading skeleton. */
  get skeleton() {
    return this.getByTestId("decks-skeleton");
  }

  /** All deck cards. */
  getDeckCards(): Locator {
    return this.page.getByTestId("deck-card");
  }

  /** Deck card by name (button with deck name). */
  getDeckCardByName(name: string): Locator {
    return this.page.getByTestId("deck-card-name").filter({ hasText: name });
  }

  /** Create/Edit deck dialog container. */
  get deckDialog() {
    return this.getByTestId("deck-dialog");
  }

  /** Deck dialog name input. */
  get deckDialogName() {
    return this.getByTestId("deck-dialog-name");
  }

  /** Deck dialog description textarea. */
  get deckDialogDescription() {
    return this.getByTestId("deck-dialog-description");
  }

  /** Deck dialog submit button ("Utwórz talię" / "Zapisz zmiany"). */
  get deckDialogSubmit() {
    return this.getByTestId("deck-dialog-submit");
  }

  /** Deck dialog cancel button. */
  get deckDialogCancel() {
    return this.getByTestId("deck-dialog-cancel");
  }

  /** Wait for decks page to be loaded (root visible). */
  async waitForLoaded() {
    await this.root.waitFor({ state: "visible" });
  }
}
