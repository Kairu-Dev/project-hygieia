import { AlertTriangle, CheckCircle2, Clock, FileCheck2 } from "lucide-react";
import type { ReferralKpiCounts } from "./types";

interface ReferralKpiStripProps {
  counts: ReferralKpiCounts;
}

export function ReferralKpiStrip({ counts }: ReferralKpiStripProps) {
  const cards = [
    {
      label: "Pending",
      value: counts.pending,
      icon: Clock,
      tone: "bg-status-warning-subtle text-status-warning-foreground",
    },
    {
      label: "Urgent / Emergency",
      value: counts.urgentOrEmergency,
      icon: AlertTriangle,
      tone: "bg-status-danger-subtle text-status-danger-foreground",
    },
    {
      label: "Accepted",
      value: counts.accepted,
      icon: CheckCircle2,
      tone: "bg-status-success-subtle text-status-success-foreground",
    },
    {
      label: "Completed",
      value: counts.completed,
      icon: FileCheck2,
      tone: "bg-status-info-subtle text-status-info-foreground",
    },
  ];

  return (
    <section
      aria-label="Referral summary metrics"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-center justify-between rounded-lg border border-border bg-card p-4"
          >
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {card.label}
              </p>
              <p className="mt-1 font-clinical text-2xl font-semibold text-foreground">
                {card.value}
              </p>
            </div>
            <span
              className={`flex size-9 items-center justify-center rounded-full ${card.tone}`}
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
          </div>
        );
      })}
    </section>
  );
}
