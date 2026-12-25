import { cn } from "@/lib/utils";
import React from "react";

export const SmallCard = ({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) => {
  return (
    <div className="min-w-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <p className={cn("truncate text-sm font-medium text-foreground", className)}>{value}</p>
    </div>
  );
};