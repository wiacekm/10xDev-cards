/**
 * StatCard - Single statistic card for Dashboard
 */

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { StatCardProps } from "./types";

export function StatCard({ title, value, icon, ariaLabel, dataTestId }: StatCardProps) {
  return (
    <Card aria-label={ariaLabel} data-testid={dataTestId}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <span className="text-muted-foreground text-sm font-medium">{title}</span>
        <span className="text-muted-foreground" aria-hidden="true">
          {icon}
        </span>
      </CardHeader>
      <CardContent>
        <span className="text-2xl font-bold">{value}</span>
      </CardContent>
    </Card>
  );
}
