"use client";

import { cn } from "@/lib/utils";

export type DailySeriesPoint = {
  dateYmd: string;
  label: string;
  total: number;
  byBranch: Array<{
    branchId: string;
    district: string;
    amount: number;
  }>;
};

type RevenueChartProps = {
  branches: Array<{ id: string; district: string }>;
  series: DailySeriesPoint[];
};

const BRANCH_BAR_COLORS = [
  "bg-primary",
  "bg-brand-deep",
  "bg-success",
  "bg-warning",
];

export function RevenueChart({ branches, series }: RevenueChartProps) {
  const maxDayTotal = Math.max(
    1,
    ...series.map((point) =>
      Math.max(point.total, ...point.byBranch.map((b) => b.amount))
    )
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {branches.map((branch, idx) => (
            <span
              key={branch.id}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"
            >
              <span
                className={cn(
                  "size-2.5 rounded-full",
                  BRANCH_BAR_COLORS[idx % BRANCH_BAR_COLORS.length]
                )}
              />
              {branch.district}
            </span>
          ))}
        </div>
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
          Tope diario: S/ {maxDayTotal.toFixed(0)}
        </span>
      </div>

      <div className="flex h-44 items-end gap-2 overflow-x-auto pb-1">
        {series.map((day) => (
          <div
            key={day.dateYmd}
            className="flex min-w-10 flex-1 flex-col items-center gap-1.5"
            title={`${day.label}: S/ ${day.total.toFixed(2)}`}
          >
            <span className="text-[10px] font-bold tabular-nums text-muted-foreground">
              {day.total > 0 ? Math.round(day.total) : ""}
            </span>

            <div className="flex h-32 w-full items-end justify-center gap-1 rounded-xl bg-background/70 px-1 py-1">
              {day.byBranch.map((b, idx) => {
                const pct = Math.max(
                  b.amount > 0 ? 8 : 2,
                  Math.round((b.amount / maxDayTotal) * 100)
                );
                return (
                  <div
                    key={b.branchId}
                    className={cn(
                      "w-2.5 rounded-t-md transition-all sm:w-3",
                      b.amount > 0
                        ? BRANCH_BAR_COLORS[idx % BRANCH_BAR_COLORS.length]
                        : "bg-muted"
                    )}
                    style={{ height: `${pct}%` }}
                    title={`${b.district} (${day.label}): S/ ${b.amount.toFixed(2)}`}
                  />
                );
              })}
            </div>

            <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">
              {day.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
