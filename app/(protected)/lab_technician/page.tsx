import Link from "next/link";
import { ArrowRight, Flask, HourglassHigh, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import db from "@/lib/db";
import {
  BentoPanel,
  EmptyState,
  KpiStrip,
  PageHeader,
  StatusBadge,
} from "@/components/primitives";

export const dynamic = "force-dynamic";

export default async function LabTechnicianPage() {
  const [pendingCount, completedCount, totalCount] = await Promise.all([
    db.labTest.count({
      where: { status: { in: ["PENDING", "Pending", "pending"] } },
    }),
    db.labTest.count({
      where: { status: { in: ["COMPLETED", "Completed", "completed"] } },
    }),
    db.labTest.count(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lab Workspace"
        subtitle="Laboratory order intake, specimen status tracking, and diagnostic verification."
        badge={
          <StatusBadge variant="scrub-medtech" dot>
            Lab / MedTech
          </StatusBadge>
        }
        actions={
          <Link
            href="/record/medical-records"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>Open Medical Records</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <KpiStrip
        columns={3}
        items={[
          {
            label: "Pending Orders",
            value: pendingCount,
            meta: "Awaiting specimen or result entry",
            icon: <HourglassHigh className="h-4 w-4" />,
            badge:
              pendingCount > 0 ? (
                <StatusBadge variant="warning" dot>
                  Queue Active
                </StatusBadge>
              ) : undefined,
          },
          {
            label: "Completed Results",
            value: completedCount,
            meta: "Recorded in patient charts",
            icon: <CheckCircle className="h-4 w-4" />,
          },
          {
            label: "Total Lab Tests",
            value: totalCount,
            meta: "All laboratory records",
            icon: <Flask className="h-4 w-4" />,
          },
        ]}
      />

      <BentoPanel
        title="Diagnostic Queue"
        subtitle="Inspect ordered laboratory tests and record results from Medical Records"
        icon={<Flask className="h-4 w-4" weight="duotone" />}
      >
        <EmptyState
          icon={<Flask className="h-6 w-6" weight="duotone" />}
          title="Manage lab records from Medical Records"
          description="Use the clinical records registry to inspect ordered tests and enter results while the dedicated bench view is being rolled out."
          action={
            <Link
              href="/record/medical-records"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <span>Go to Medical Records</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      </BentoPanel>
    </div>
  );
}
