import { Page, Locator } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Library (/app/library).
 * Represents the whole library view: header, search, filters, table/list, pagination, empty state, batch bar.
 */
export class LibraryPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to library (requires authenticated session). */
  async goto() {
    await super.goto("/app/library");
  }

  /** Root library container (main content area). */
  get root() {
    return this.getByTestId("library-page");
  }

  /** Main heading ("Moja Biblioteka"). */
  get heading() {
    return this.getByTestId("library-heading");
  }

  /** Description text under heading. */
  get description() {
    return this.getByTestId("library-description");
  }

  /** Search bar wrapper (input inside has aria-label "Wyszukaj fiszki"). */
  get search() {
    return this.getByTestId("library-search");
  }

  /** Filters panel (tags, deck, state, archived). */
  get filtersPanel() {
    return this.getByTestId("library-filters-panel");
  }

  /** Clear filters button (visible when filters are active). */
  get clearFiltersButton() {
    return this.getByTestId("library-clear-filters");
  }

  /** Sort dropdown trigger. */
  get sortDropdown() {
    return this.getByTestId("library-sort-dropdown");
  }

  /** Flashcards table container. */
  get table() {
    return this.getByTestId("library-table");
  }

  /** Table rows (flashcard rows). */
  getTableRows(): Locator {
    return this.page.getByTestId("library-table-row");
  }

  /** Table row by card id (data-card-id). */
  getTableRowByCardId(cardId: string): Locator {
    return this.page.getByTestId("library-table-row").filter({ has: this.page.locator(`[data-card-id="${cardId}"]`) });
  }

  /** Results count text (e.g. "Wyświetlono X z Y fiszek"). */
  get resultsCount() {
    return this.getByTestId("library-results-count");
  }

  /** Empty state container (no flashcards or no results). */
  get emptyState() {
    return this.getByTestId("library-empty-state");
  }

  /** Empty state CTA link "Generuj fiszki z AI". */
  get emptyStateCta() {
    return this.getByTestId("library-empty-state-cta");
  }

  /** Empty state "Wyczyść filtry" button (no-results variant). */
  get emptyStateClearFilters() {
    return this.getByTestId("library-empty-state-clear-filters");
  }

  /** Pagination nav. */
  get pagination() {
    return this.getByTestId("library-pagination");
  }

  /** Batch operations bar (visible when at least one card selected). */
  get batchBar() {
    return this.getByTestId("library-batch-bar");
  }

  /** Loading skeleton (visible while data is loading). */
  get skeleton() {
    return this.getByTestId("library-skeleton");
  }

  /** Wait for library page to be loaded (root and heading visible). */
  async waitForLoaded() {
    await this.root.waitFor({ state: "visible" });
    await this.heading.waitFor({ state: "visible" });
  }

  /** Wait for empty state to be visible. */
  async waitForEmptyState() {
    await this.emptyState.waitFor({ state: "visible" });
  }

  /** Wait for table to be visible (has rows or "Brak fiszek" message). */
  async waitForTable() {
    await this.table.waitFor({ state: "visible" });
  }
}
