/**
 * DashboardHero - Welcome section with due cards count
 */

import type { DashboardHeroProps } from "./types";

export function DashboardHero({ dueCount, userName }: DashboardHeroProps) {
  const greeting = userName ? `Witaj, ${userName}` : "Dashboard";
  const dueText =
    dueCount === 0
      ? "Brak kart do nauki dziś"
      : dueCount === 1
        ? "1 karta do nauki dziś"
        : `${dueCount} kart do nauki dziś`;

  return (
    <section aria-labelledby="dashboard-heading" data-testid="dashboard-hero">
      <h1 id="dashboard-heading" className="text-2xl font-bold tracking-tight" data-testid="dashboard-heading">
        {greeting}
      </h1>
      <p
        className={`mt-2 text-lg ${dueCount > 0 ? "text-primary font-medium" : "text-muted-foreground"}`}
        data-testid="dashboard-due-count"
      >
        {dueText}
      </p>
    </section>
  );
}
