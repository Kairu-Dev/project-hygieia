import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusBadgeVariant =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "scrub-doctor"
  | "scrub-nurse"
  | "scrub-medtech"
  | "scrub-admin"
  | "scrub-cashier"
  | "scrub-patient";

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  neutral: "bg-surface-subtle text-foreground border-border",
  info: "bg-status-info-subtle text-status-info-foreground border-status-info/25",
  success: "bg-status-success-subtle text-status-success-foreground border-status-success/25",
  warning: "bg-status-warning-subtle text-status-warning-foreground border-status-warning/25",
  danger: "bg-status-danger-subtle text-status-danger-foreground border-status-danger/25",
  "scrub-doctor": "bg-scrub-doctor/10 text-scrub-doctor border-scrub-doctor/25",
  "scrub-nurse": "bg-scrub-nurse/10 text-scrub-nurse border-scrub-nurse/25",
  "scrub-medtech": "bg-scrub-medtech/10 text-scrub-medtech border-scrub-medtech/25",
  "scrub-admin": "bg-scrub-admin/10 text-scrub-admin border-scrub-admin/25",
  "scrub-cashier": "bg-scrub-cashier/10 text-scrub-cashier border-scrub-cashier/25",
  "scrub-patient": "bg-scrub-patient-surface text-scrub-patient-text border-scrub-patient/25",
};

const DOT_CLASSES: Record<StatusBadgeVariant, string> = {
  neutral: "bg-muted-foreground",
  info: "bg-status-info",
  success: "bg-status-success",
  warning: "bg-status-warning",
  danger: "bg-status-danger",
  "scrub-doctor": "bg-scrub-doctor",
  "scrub-nurse": "bg-scrub-nurse",
  "scrub-medtech": "bg-scrub-medtech",
  "scrub-admin": "bg-scrub-admin",
  "scrub-cashier": "bg-scrub-cashier",
  "scrub-patient": "bg-scrub-patient",
};

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusBadgeVariant;
  dot?: boolean;
  icon?: React.ReactNode;
}

export function StatusBadge({
  variant = "neutral",
  dot = false,
  icon,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : dot ? (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT_CLASSES[variant])}
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
