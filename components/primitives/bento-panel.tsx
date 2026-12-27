import * as React from "react";
import { cn } from "@/lib/utils";

export interface BentoPanelProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  divided?: boolean;
  bodyClassName?: string;
}

export function BentoPanel({
  title,
  subtitle,
  icon,
  actions,
  divided = false,
  className,
  bodyClassName,
  children,
  ...props
}: BentoPanelProps) {
  const hasHeader = Boolean(title || subtitle || icon || actions);

  return (
    <section
      className={cn(
        "bento-panel h-fit min-w-0 overflow-hidden rounded-2xl border border-border bg-card",
        className
      )}
      {...props}
    >
      {hasHeader ? (
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon ? (
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted-foreground"
                aria-hidden="true"
              >
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <h2 className="truncate font-display text-sm font-bold text-foreground">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className="flex shrink-0 items-center gap-2 print-hidden">
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      <div
        className={cn(
          divided ? "divide-y divide-border" : "p-5",
          bodyClassName
        )}
      >
        {children}
      </div>
    </section>
  );
}
