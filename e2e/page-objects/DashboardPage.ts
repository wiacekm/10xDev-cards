import { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for Dashboard (/app/dashboard).
 * Represents the whole dashboard view: Hero, Quick Actions, Statistics, Recent Activity, Empty State.
 */
export class DashboardPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Navigate to dashboard (requires authenticated session). */
  async goto() {
    await super.goto("/app/dashboard");
  }

  /** Root dashboard container (wait for React to render). */
  get root() {
    return this.getByTestId("dashboard-page");
  }

  /** Main heading (e.g. "Dashboard" or "Witaj, ..."). */
  get heading() {
    return this.getByTestId("dashboard-heading");
  }

  /** Due cards count text (e.g. "Brak kart do nauki dziś"). */
  get dueCount() {
    return this.getByTestId("dashboard-due-count");
  }

  /** Quick actions section. */
  get quickActions() {
    return this.getByTestId("dashboard-quick-actions");
  }

  /** "Generuj fiszki" link to /app/generate. */
  get generateButton() {
    return this.getByTestId("dashboard-generate-button");
  }

  /** "Rozpocznij naukę" button. */
  get startLearningButton() {
    return this.getByTestId("dashboard-start-learning-button");
  }

  /** Statistics grid (total, due, reviewed, streak). */
  get statistics() {
    return this.getByTestId("dashboard-statistics");
  }

  get statTotal() {
    return this.getByTestId("dashboard-stat-total");
  }

  get statDue() {
    return this.getByTestId("dashboard-stat-due");
  }

  get statReviewed() {
    return this.getByTestId("dashboard-stat-reviewed");
  }

  get statStreak() {
    return this.getByTestId("dashboard-stat-streak");
  }

  /** Recent activity section. */
  get recentActivity() {
    return this.getByTestId("dashboard-recent-activity");
  }

  /** Empty state container (when user has no cards). */
  get emptyState() {
    return this.getByTestId("dashboard-empty-state");
  }

  /** Empty state CTA "Generuj fiszki" link. */
  get emptyStateCta() {
    return this.getByTestId("dashboard-empty-state-cta");
  }

  /** Wait for dashboard to be loaded (root visible). */
  async waitForLoaded() {
    await this.root.waitFor({ state: "visible" });
  }
}
