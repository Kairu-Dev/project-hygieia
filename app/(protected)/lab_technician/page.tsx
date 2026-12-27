import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Flask,
  HourglassHigh,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import { getLabQueueData } from "@/utils/services/lab";
import {
  KpiStrip,
  PageHeader,
  StatusBadge,
} from "@/components/primitives";
import { LabWorkbench } from "@/components/lab/lab-workbench";

export const dynamic = "force-dynamic";

export default async function LabTechnicianPage() {
  const { items, counts } = await getLabQueueData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lab Workspace"
        subtitle="Urgency-prioritized diagnostic queue, specimen tracking, and MedTech verification."
        badge={
          <StatusBadge variant="scrub-medtech" dot>
            Lab / MedTech
          </StatusBadge>
        }
        actions={
          <Link
            href="/record/medical-records"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <span>Medical Records</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <KpiStrip
        columns={4}
        items={[
          {
            label: "Pending Collection",
            value: counts.pending,
            meta: "Awaiting specimen intake",
            icon: <HourglassHigh className="h-4 w-4" />,
            badge:
              counts.pending > 0 ? (
                <StatusBadge variant="warning" dot>
                  Queue Active
                </StatusBadge>
              ) : undefined,
          },
          {
            label: "In Processing",
            value: counts.inProgress,
            meta: "Collected or running assay",
            icon: <Flask className="h-4 w-4" />,
          },
          {
            label: "Flagged Results",
            value: counts.flagged,
            meta: "Abnormal or critical",
            icon: <WarningCircle className="h-4 w-4" />,
            badge:
              counts.flagged > 0 ? (
                <StatusBadge variant="danger" dot>
                  Review
                </StatusBadge>
              ) : undefined,
          },
          {
            label: "Verified",
            value: counts.verified,
            meta: "Released to patient charts",
            icon: <CheckCircle className="h-4 w-4" />,
          },
        ]}
      />

      <LabWorkbench initialItems={items} />
    </div>
  );
}
