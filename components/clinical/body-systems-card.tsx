"use client";

import { useState } from "react";
import { AlertTriangle, Flame, Heart, Wind } from "lucide-react";
import type { BodySystemSummary, ClinicalSeverity } from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BodySystemsCardProps {
  systems: BodySystemSummary[];
}

const STATUS_BADGE: Record<ClinicalSeverity, string> = {
  normal: "bg-status-success-subtle text-status-success-foreground",
  warning: "bg-status-warning-subtle text-status-warning-foreground",
  danger: "bg-status-danger-subtle text-status-danger-foreground",
  unknown: "bg-muted text-muted-foreground",
};

const NODE_FILL: Record<ClinicalSeverity, string> = {
  normal: "var(--status-success)",
  warning: "var(--status-warning)",
  danger: "var(--status-danger)",
  unknown: "var(--muted-foreground)",
};

const SYSTEM_ICON = {
  cardiovascular: Heart,
  respiratory: Wind,
  metabolic: Flame,
  allergies: AlertTriangle,
} as const;

export function BodySystemsCard({ systems }: BodySystemsCardProps) {
  const [view, setView] = useState<"map" | "list">("map");

  const cardio = systems.find((s) => s.id === "cardiovascular");
  const resp = systems.find((s) => s.id === "respiratory");
  const metab = systems.find((s) => s.id === "metabolic");
  const allergy = systems.find((s) => s.id === "allergies");

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base font-semibold">Body Systems</CardTitle>
          <p className="text-xs text-muted-foreground">
            2D clinical status summary derived from vitals and history
          </p>
        </div>

        <div
          role="group"
          aria-label="Body systems view mode"
          className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => setView("map")}
            aria-pressed={view === "map"}
            className={cn(
              "rounded px-2.5 py-1 font-medium transition-colors",
              view === "map"
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Systems Map
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
            className={cn(
              "rounded px-2.5 py-1 font-medium transition-colors",
              view === "list"
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            List Overview
          </button>
        </div>
      </CardHeader>

      <CardContent>
        {view === "map" ? (
          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
            <div className="flex justify-center md:col-span-5">
              <svg
                viewBox="0 0 180 230"
                className="h-52 w-40 text-muted-foreground"
                role="img"
                aria-label="2D body systems indicator diagram"
              >
                <circle
                  cx="90"
                  cy="28"
                  r="16"
                  fill="var(--surface-subtle)"
                  stroke="var(--border)"
                  strokeWidth="1.5"
                />
                <path
                  d="M62 56 C62 48 118 48 118 56 L124 128 C124 136 116 142 110 142 L108 214 L94 214 L92 152 L88 152 L86 214 L72 214 L70 142 C64 142 56 136 56 128 Z"
                  fill="var(--surface-subtle)"
                  stroke="var(--border)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="98"
                  cy="82"
                  r="7"
                  fill={NODE_FILL[cardio?.status ?? "unknown"]}
                />
                <circle
                  cx="78"
                  cy="76"
                  r="7"
                  fill={NODE_FILL[resp?.status ?? "unknown"]}
                />
                <circle
                  cx="90"
                  cy="116"
                  r="7"
                  fill={NODE_FILL[metab?.status ?? "unknown"]}
                />
                <circle
                  cx="90"
                  cy="28"
                  r="5"
                  fill={NODE_FILL[allergy?.status ?? "unknown"]}
                />
              </svg>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:col-span-7">
              {systems.map((sys) => {
                const Icon = SYSTEM_ICON[sys.id];
                return (
                  <div
                    key={sys.id}
                    className="rounded-md border border-border bg-surface-subtle p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        {sys.name}
                      </span>
                      <span className={cn("status-badge px-2 py-0.5 text-[11px]", STATUS_BADGE[sys.status])}>
                        {sys.statusLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 font-clinical text-sm font-semibold text-foreground">
                      {sys.metric}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {sys.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {systems.map((sys) => {
              const Icon = SYSTEM_ICON[sys.id];
              return (
                <div
                  key={sys.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span className="text-sm font-medium text-foreground">
                        {sys.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {sys.summary}
                    </p>
                    {sys.conditions.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {sys.conditions.map((cond) => (
                          <span
                            key={cond}
                            className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] text-foreground"
                          >
                            {cond}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-clinical text-xs font-medium text-foreground">
                      {sys.metric}
                    </span>
                    <span className={cn("status-badge", STATUS_BADGE[sys.status])}>
                      {sys.statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
