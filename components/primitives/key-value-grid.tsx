import * as React from "react";
import { cn } from "@/lib/utils";

export interface KeyValueItem {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  fullWidth?: boolean;
}

export interface KeyValueGridProps extends React.HTMLAttributes<HTMLDListElement> {
  items: KeyValueItem[];
  columns?: 2 | 3;
}

export function KeyValueGrid({
  items,
  columns = 2,
  className,
  ...props
}: KeyValueGridProps) {
  return (
    <dl
      className={cn(
        "grid grid-cols-1 divide-y divide-border sm:divide-y-0",
        columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
        className
      )}
      {...props}
    >
      {items.map((item, idx) => (
        <div
          key={`${item.label}-${idx}`}
          className={cn(
            "flex min-w-0 flex-col gap-0.5 border-border py-2.5 sm:border-b sm:px-3",
            item.fullWidth && (columns === 3 ? "sm:col-span-3" : "sm:col-span-2")
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            {item.label}
          </dt>
          <dd
            className={cn(
              "break-words text-sm text-foreground",
              item.mono && "font-clinical"
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
