import * as React from "react";
import { cn } from "@/lib/utils";
import { getInitials } from "@/utils";

export type ScrubRingTone =
  | "none"
  | "doctor"
  | "nurse"
  | "medtech"
  | "admin"
  | "cashier"
  | "patient";

const RING_CLASSES: Record<ScrubRingTone, string> = {
  none: "ring-1 ring-border",
  doctor: "ring-2 ring-scrub-doctor ring-offset-1 ring-offset-card",
  nurse: "ring-2 ring-scrub-nurse ring-offset-1 ring-offset-card",
  medtech: "ring-2 ring-scrub-medtech ring-offset-1 ring-offset-card",
  admin: "ring-2 ring-scrub-admin ring-offset-1 ring-offset-card",
  cashier: "ring-2 ring-scrub-cashier ring-offset-1 ring-offset-card",
  patient: "ring-2 ring-scrub-patient ring-offset-1 ring-offset-card",
};

export interface UserCellProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  meta?: string;
  avatarUrl?: string | null;
  scrubTone?: ScrubRingTone;
  size?: "sm" | "md";
}

export function UserCell({
  name,
  meta,
  avatarUrl,
  scrubTone = "none",
  size = "md",
  className,
  ...props
}: UserCellProps) {
  const avatarSize = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-xs";

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)} {...props}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-subtle font-semibold text-foreground",
          avatarSize,
          RING_CLASSES[scrubTone]
        )}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{getInitials(name) || "?"}</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        {meta ? (
          <p className="truncate font-clinical text-xs text-muted-foreground">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
}
