import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Deck Detail (/app/decks/:id).
 * Represents the deck detail view: header, stats, add cards section (manual), current cards, Start Learning.
 */

export class DeckDetailPage extends BasePage {
  constructor(page: Page, deckId: string) {
    super(page);
    this.deckId = deckId;
  }

  private readonly deckId: string;

  /** Navigate to deck detail */
  async goto() {
    await super.goto(`/app/decks/${this.deckId}`);
  }

  /** Add cards section search input (manual deck) */
  get addCardsSearchInput() {
    return this.page.getByPlaceholder(/Szukaj fiszek do dodania/i);
  }

  /** Add selected button (e.g. "Dodaj 1 fiszkę", "Dodaj X fiszek") */
  get addSelectedButton() {
    return this.page.getByRole("button", { name: /Dodaj \d+ fiszk/i });
  }

  /** Section heading "Dodaj fiszki" */
  get addCardsHeading() {
    return this.page.getByRole("heading", { name: /Dodaj fiszki/i });
  }

  /** Wait for deck detail to load (add cards section visible for manual deck) */
  async waitForLoaded() {
    await this.addCardsHeading.waitFor({ state: "visible", timeout: 15_000 });
  }

  /** Search for cards to add (min 2 chars triggers search) */
  async searchCardsToAdd(query: string) {
    await this.addCardsSearchInput.fill(query);
  }

  /** First checkbox in add-cards search results (visible after search returns results) */
  get firstSearchResultCheckbox() {
    return this.page.getByRole("checkbox").first();
  }
}
