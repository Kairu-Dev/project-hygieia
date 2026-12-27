import { AlertTriangle, CheckCircle2, Clock, FileCheck2 } from "lucide-react";
import { KpiStrip } from "@/components/primitives";
import type { ReferralKpiCounts } from "./types";

interface ReferralKpiStripProps {
  counts: ReferralKpiCounts;
}

export function ReferralKpiStrip({ counts }: ReferralKpiStripProps) {
  return (
    <section aria-label="Referral summary metrics">
      <KpiStrip
        columns={4}
        items={[
          {
            label: "Pending",
            value: counts.pending,
            meta: "Awaiting triage review",
            icon: <Clock className="size-4 text-status-warning-foreground" />,
          },
          {
            label: "Urgent / Emergency",
            value: counts.urgentOrEmergency,
            meta: "Priority attention",
            icon: (
              <AlertTriangle className="size-4 text-status-danger-foreground" />
            ),
          },
          {
            label: "Accepted",
            value: counts.accepted,
            meta: "Active specialist handoff",
            icon: (
              <CheckCircle2 className="size-4 text-status-success-foreground" />
            ),
          },
          {
            label: "Completed",
            value: counts.completed,
            meta: "Closed referrals",
            icon: <FileCheck2 className="size-4 text-status-info-foreground" />,
          },
        ]}
      />
    </section>
  );
}
