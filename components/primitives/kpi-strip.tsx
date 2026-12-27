import * as React from "react";
import { cn } from "@/lib/utils";

export interface KpiItem {
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface KpiStripProps extends React.HTMLAttributes<HTMLDivElement> {
  items: KpiItem[];
  columns?: 2 | 3 | 4;
}

const COLUMN_CLASSES: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
};

export function KpiStrip({
  items,
  columns = 4,
  className,
  ...props
}: KpiStripProps) {
  return (
    <div
      className={cn(
        "stat-card grid gap-3 overflow-hidden rounded-2xl border border-border bg-card p-1 sm:gap-0 sm:p-0",
        columns === 4 ? "lg:divide-x lg:divide-border" : "sm:divide-x sm:divide-border",
        COLUMN_CLASSES[columns],
        className
      )}
      {...props}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-col justify-between gap-2 px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-muted-foreground">
              {item.label}
            </span>
            {item.icon ? (
              <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-clinical text-2xl font-semibold tracking-tight text-foreground">
              {item.value}
            </span>
            {item.badge}
          </div>
          {item.meta ? (
            <span className="truncate text-xs text-muted-foreground">
              {item.meta}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
