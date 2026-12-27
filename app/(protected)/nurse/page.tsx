import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import {
  CalendarPlus,
  CheckCircle,
  Heartbeat,
  Stethoscope,
  Users,
} from "@phosphor-icons/react/dist/ssr";
import {
  BentoPanel,
  EmptyState,
  KpiStrip,
  PageHeader,
  StatusBadge,
  UserCell,
} from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { IntakeVitalsStation } from "@/components/nurse/intake-vitals-station";
import { getNurseIntakeStationData } from "@/utils/services/staff";

const NurseDashboard = async () => {
  const user = await currentUser();
  const intake = await getNurseIntakeStationData();

  const vitalsNeededCount = intake.waitingQueue.filter(
    (item) => (item.medical[0]?.vital_signs.length ?? 0) === 0
  ).length;
  const checkedInCount = intake.waitingQueue.filter(
    (item) => item.status === "CHECKED_IN"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Intake & Vitals Station · Nurse ${user?.firstName ?? ""}`.trim()}
        subtitle="Waiting-room check-in, rapid vitals capture with physiological guardrails, and on-duty doctor routing"
        badge={
          <StatusBadge variant="scrub-nurse" dot>
            Triage Active
          </StatusBadge>
        }
        actions={
          <Button size="sm" asChild>
            <Link href="/record/appointments">
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Assisted Booking
            </Link>
          </Button>
        }
      />

      <KpiStrip
        items={[
          {
            label: "Waiting Room",
            value: intake.waitingQueue.length,
            meta: `${checkedInCount} checked in`,
            icon: <Users className="h-4 w-4 text-scrub-nurse" />,
          },
          {
            label: "Vitals Needed",
            value: vitalsNeededCount,
            meta: "Pending initial vitals capture",
            icon: <Heartbeat className="h-4 w-4 text-status-warning" />,
          },
          {
            label: "Vitals Today",
            value: intake.recentVitalsCount,
            meta: "Completed intake readings",
            icon: <CheckCircle className="h-4 w-4 text-status-success" />,
          },
          {
            label: "Doctors On Duty",
            value: intake.onDutyDoctors.length,
            meta: "Available for routing today",
            icon: <Stethoscope className="h-4 w-4 text-scrub-doctor" />,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <BentoPanel
            title="Waiting Room & Quick Vitals"
            subtitle="Inline check-in, guarded vitals entry, and 1-click Emergency escalation"
            icon={<Heartbeat className="h-4 w-4 text-scrub-nurse" />}
            divided
          >
            <IntakeVitalsStation items={intake.waitingQueue} />
          </BentoPanel>
        </div>

        <aside className="xl:col-span-4">
          <BentoPanel
            title="On-Duty Doctors"
            subtitle="Active physicians scheduled today"
            icon={<Stethoscope className="h-4 w-4 text-scrub-doctor" />}
            divided
          >
            {intake.onDutyDoctors.length > 0 ? (
              intake.onDutyDoctors.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/record/doctors/${doc.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-subtle/60"
                >
                  <UserCell
                    name={doc.name}
                    meta={doc.specialization}
                    avatarUrl={doc.img}
                    scrubTone="doctor"
                    size="sm"
                  />
                  <StatusBadge variant="scrub-doctor">
                    {doc.availability_status || "AVAILABLE"}
                  </StatusBadge>
                </Link>
              ))
            ) : (
              <div className="p-5">
                <EmptyState
                  title="No doctors scheduled"
                  description="Physicians with active today shifts will appear here."
                />
              </div>
            )}
          </BentoPanel>
        </aside>
      </div>
    </div>
  );
};

export default NurseDashboard;
