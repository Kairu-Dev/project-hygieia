import Link from "next/link";
import {
  ArrowsLeftRight,
  Buildings,
  Gear,
  Receipt,
  Users,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import { KpiStrip, PageHeader, StatusBadge } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { HospitalCommandView } from "@/components/admin/hospital-command-view";
import {
  getAdminCommandData,
  getAdminDashboardStatistics,
} from "@/utils/services/admin";

const AdminDashboard = async () => {
  const [stats, command] = await Promise.all([
    getAdminDashboardStatistics(),
    getAdminCommandData(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hospital Command View"
        subtitle="Department capacity, live triage exceptions, and staffing coverage across Hygieia"
        badge={
          <StatusBadge variant="scrub-admin" dot>
            Operations Live
          </StatusBadge>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/system-settings?cat=keywords">
                <Gear className="h-4 w-4" aria-hidden="true" />
                System Settings
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/record/doctors">Manage Providers</Link>
            </Button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: "Active Queue",
            value: command.opsCounters.activeQueue,
            meta: `${stats.totalDoctors ?? 0} physicians registered`,
            icon: <Buildings className="h-4 w-4 text-scrub-admin" />,
          },
          {
            label: "Emergency Cases",
            value: command.opsCounters.emergencyActive,
            meta: "Active high-acuity visits",
            icon: <WarningCircle className="h-4 w-4 text-status-danger" />,
          },
          {
            label: "Unpaid Invoices",
            value: command.opsCounters.unpaidPayments,
            meta: "Open balances awaiting settlement",
            icon: <Receipt className="h-4 w-4 text-scrub-cashier" />,
          },
          {
            label: "Pending Referrals",
            value: command.opsCounters.pendingReferrals,
            meta: `${stats.totalPatient ?? 0} total patients`,
            icon: <ArrowsLeftRight className="h-4 w-4 text-status-info" />,
          },
        ]}
      />

      <HospitalCommandView
        departmentLoad={command.departmentLoad}
        exceptions={command.exceptions}
        doctorsOnDuty={command.doctorsOnDuty}
        staffByRole={command.staffByRole}
      />

      <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/50 px-5 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <Users className="h-4 w-4" aria-hidden="true" />
          Total completed consultations recorded: {stats.appointmentCounts?.COMPLETED ?? 0}
        </span>
        <Link
          href="/record/users"
          className="font-medium text-foreground hover:underline"
        >
          View All System Users →
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
