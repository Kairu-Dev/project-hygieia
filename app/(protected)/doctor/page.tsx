import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import {
  ArrowRight,
  ArrowsLeftRight,
  CalendarCheck,
  Clock,
  Stethoscope,
  WarningCircle,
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
import { ShiftCockpitQueue } from "@/components/doctor/shift-cockpit-queue";
import {
  getDoctorDashboardStatistics,
  getDoctorShiftCockpitData,
} from "@/utils/services/doctor";

const DoctorDashboard = async () => {
  const user = await currentUser();
  const userId = user?.id ?? "";

  const [stats, cockpit] = await Promise.all([
    getDoctorDashboardStatistics(),
    getDoctorShiftCockpitData(userId),
  ]);

  const urgentCount = cockpit.queue.filter(
    (q) => q.priority_level === "EMERGENCY" || q.priority_level === "URGENT"
  ).length;
  const checkedInCount = cockpit.queue.filter(
    (q) => q.status === "CHECKED_IN" || q.status === "IN_CONSULTATION"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Shift Cockpit · Dr. ${user?.firstName ?? "Physician"}`}
        subtitle="Prioritized triage queue, today's consultation schedule, and pending HERMES referrals"
        badge={
          <StatusBadge variant="scrub-doctor" dot>
            On Shift
          </StatusBadge>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/doctor/referral-management">
                <ArrowsLeftRight className="h-4 w-4" aria-hidden="true" />
                HERMES Referrals
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/record/doctors/${userId}`}>My Profile</Link>
            </Button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: "Active Queue",
            value: cockpit.queue.length,
            meta: `${checkedInCount} checked in / active`,
            icon: <Stethoscope className="h-4 w-4 text-scrub-doctor" />,
          },
          {
            label: "Urgent / Emergency",
            value: urgentCount,
            meta: "Requires priority review",
            icon: <WarningCircle className="h-4 w-4 text-status-danger" />,
          },
          {
            label: "Completed Visits",
            value: stats.appointmentCounts?.COMPLETED ?? 0,
            meta: "Total completed consultations",
            icon: <CalendarCheck className="h-4 w-4 text-status-success" />,
          },
          {
            label: "Pending Referrals",
            value: cockpit.pendingReferrals.length,
            meta: "Awaiting action in HERMES",
            icon: <ArrowsLeftRight className="h-4 w-4 text-status-warning" />,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <BentoPanel
            title="Prioritized Triage Queue"
            subtitle="Explainable priority scoring sorted by acuity and arrival"
            icon={<Stethoscope className="h-4 w-4 text-scrub-doctor" />}
            divided
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/record/appointments">
                  Full Schedule
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            }
          >
            <ShiftCockpitQueue items={cockpit.queue} />
          </BentoPanel>
        </div>

        <aside className="flex flex-col gap-6 xl:col-span-4">
          <BentoPanel
            title="Today's Schedule"
            subtitle={`${cockpit.todaySchedule.length} visits scheduled today`}
            icon={<Clock className="h-4 w-4 text-status-info" />}
            divided
          >
            {cockpit.todaySchedule.length > 0 ? (
              cockpit.todaySchedule.map((apt) => (
                <Link
                  key={apt.id}
                  href={`/record/appointments/${apt.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-subtle/60"
                >
                  <UserCell
                    name={`${apt.patient.first_name} ${apt.patient.last_name}`}
                    meta={`${apt.time} · ${apt.type}`}
                    avatarUrl={apt.patient.img}
                    size="sm"
                  />
                  <StatusBadge
                    variant={
                      apt.status === "COMPLETED"
                        ? "success"
                        : apt.status === "IN_CONSULTATION"
                          ? "info"
                          : "neutral"
                    }
                  >
                    {apt.status.replaceAll("_", " ")}
                  </StatusBadge>
                </Link>
              ))
            ) : (
              <div className="p-5">
                <EmptyState
                  title="No visits today"
                  description="Scheduled consultations for today will appear here."
                />
              </div>
            )}
          </BentoPanel>

          <BentoPanel
            title="Pending HERMES Referrals"
            subtitle="Inbound & outbound specialist handoffs"
            icon={<ArrowsLeftRight className="h-4 w-4 text-status-warning" />}
            divided
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/doctor/referral-management">Open</Link>
              </Button>
            }
          >
            {cockpit.pendingReferrals.length > 0 ? (
              cockpit.pendingReferrals.map((ref) => (
                <Link
                  key={ref.id}
                  href="/doctor/referral-management"
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-subtle/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {ref.patient.first_name} {ref.patient.last_name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {ref.referred_department} · {ref.referral_number}
                    </p>
                  </div>
                  <StatusBadge
                    variant={
                      ref.urgency === "EMERGENCY"
                        ? "danger"
                        : ref.urgency === "URGENT"
                          ? "warning"
                          : "info"
                    }
                  >
                    {ref.urgency}
                  </StatusBadge>
                </Link>
              ))
            ) : (
              <div className="p-5">
                <EmptyState
                  title="No pending referrals"
                  description="All specialist handoffs are up to date."
                />
              </div>
            )}
          </BentoPanel>
        </aside>
      </div>
    </div>
  );
};

export default DoctorDashboard;
