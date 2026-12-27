import Link from "next/link";
import {
  Buildings,
  Gear,
  ShieldCheck,
  UserPlus,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import {
  BentoPanel,
  EmptyState,
  StatusBadge,
  UserCell,
} from "@/components/primitives";
import { Button } from "@/components/ui/button";

export interface DepartmentLoadRow {
  department: string;
  doctorsTotal: number;
  doctorsOnDuty: number;
  activeQueue: number;
  emergencyCount: number;
}

export interface OpsExceptionRow {
  id: number;
  patientName: string;
  doctorName: string;
  department: string;
  priorityLevel: string;
  overrideReason: string | null;
  time: string;
  status: string;
}

export interface StaffGroupMember {
  id: string;
  name: string;
  role?: string;
  department: string | null;
  status?: string;
  specialization?: string;
  img: string | null;
}

export interface HospitalCommandViewProps {
  departmentLoad: DepartmentLoadRow[];
  exceptions: OpsExceptionRow[];
  doctorsOnDuty: StaffGroupMember[];
  staffByRole: {
    NURSE: StaffGroupMember[];
    LAB_TECHNICIAN: StaffGroupMember[];
    CASHIER: StaffGroupMember[];
    ADMIN: StaffGroupMember[];
  };
}

export function HospitalCommandView({
  departmentLoad,
  exceptions,
  doctorsOnDuty,
  staffByRole,
}: HospitalCommandViewProps) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="flex flex-col gap-6 xl:col-span-8">
        <BentoPanel
          title="Department Capacity & Load Matrix"
          subtitle="Live active queue vs. scheduled physician coverage by department"
          icon={<Buildings className="h-4 w-4 text-scrub-admin" />}
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/record/appointments">Manage Queue</Link>
            </Button>
          }
          bodyClassName="p-0"
        >
          {departmentLoad.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle/60 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">On Duty</th>
                    <th className="px-4 py-3 font-medium">Active Queue</th>
                    <th className="px-4 py-3 font-medium">Load Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {departmentLoad.map((row) => {
                    const ratio =
                      row.doctorsOnDuty > 0
                        ? row.activeQueue / row.doctorsOnDuty
                        : row.activeQueue;
                    const loadVariant =
                      row.emergencyCount > 0 || ratio >= 6
                        ? "danger"
                        : ratio >= 3
                          ? "warning"
                          : "success";
                    const loadLabel =
                      row.emergencyCount > 0
                        ? `${row.emergencyCount} Emergency`
                        : ratio >= 6
                          ? "High Load"
                          : ratio >= 3
                            ? "Moderate"
                            : "Balanced";

                    return (
                      <tr key={row.department} className="hover:bg-surface-subtle/40">
                        <td className="px-5 py-3 font-medium text-foreground">
                          {row.department}
                        </td>
                        <td className="px-4 py-3 font-clinical text-muted-foreground">
                          {row.doctorsOnDuty} / {row.doctorsTotal}
                        </td>
                        <td className="px-4 py-3 font-clinical font-semibold text-foreground">
                          {row.activeQueue}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge variant={loadVariant} dot>
                            {loadLabel}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No department data"
                description="Assign departments to doctors to populate live capacity metrics."
              />
            </div>
          )}
        </BentoPanel>

        <BentoPanel
          title="Live Ops Exceptions"
          subtitle="Emergency triage entries and manual priority overrides"
          icon={<WarningCircle className="h-4 w-4 text-status-danger" />}
          divided
        >
          {exceptions.length > 0 ? (
            exceptions.map((ex) => (
              <Link
                key={ex.id}
                href={`/record/appointments/${ex.id}`}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface-subtle/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {ex.patientName} · {ex.department}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {ex.doctorName} · {ex.time}
                    {ex.overrideReason ? ` · Reason: ${ex.overrideReason}` : ""}
                  </p>
                </div>
                <StatusBadge
                  variant={ex.priorityLevel === "EMERGENCY" ? "danger" : "warning"}
                  dot
                >
                  {ex.priorityLevel}
                </StatusBadge>
              </Link>
            ))
          ) : (
            <div className="p-5">
              <EmptyState
                title="No active exceptions"
                description="All queues are operating within normal triage thresholds."
              />
            </div>
          )}
        </BentoPanel>
      </div>

      <aside className="flex flex-col gap-6 xl:col-span-4">
        <BentoPanel
          title="Command Controls"
          subtitle="Direct access to ATHENA triage & AEGIS services"
          icon={<ShieldCheck className="h-4 w-4 text-scrub-admin" />}
          bodyClassName="space-y-2.5"
        >
          <Button variant="outline" size="sm" asChild className="w-full justify-start">
            <Link href="/system-settings?cat=keywords">
              <Gear className="h-4 w-4" aria-hidden="true" />
              ATHENA · Symptom Keywords
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="w-full justify-start">
            <Link href="/system-settings?cat=services">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              AEGIS · Clinic Services
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="w-full justify-start">
            <Link href="/record/doctors">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Manage Physicians
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="w-full justify-start">
            <Link href="/record/staffs">
              <UsersThree className="h-4 w-4" aria-hidden="true" />
              Manage Nursing &amp; Staff
            </Link>
          </Button>
        </BentoPanel>

        <BentoPanel
          title="On-Duty Staff by Role"
          subtitle="Grouped by Hygieia scrub role color-wheel"
          icon={<UsersThree className="h-4 w-4 text-scrub-admin" />}
          divided
        >
          <div className="space-y-2 px-5 py-3.5">
            <div className="flex items-center justify-between">
              <StatusBadge variant="scrub-doctor" dot>
                Doctors
              </StatusBadge>
              <span className="font-clinical text-xs font-semibold text-foreground">
                {doctorsOnDuty.length}
              </span>
            </div>
            {doctorsOnDuty.slice(0, 3).map((doc) => (
              <UserCell
                key={doc.id}
                name={doc.name}
                meta={doc.specialization || doc.department || undefined}
                avatarUrl={doc.img}
                scrubTone="doctor"
                size="sm"
              />
            ))}
          </div>

          <div className="flex items-center justify-between px-5 py-3">
            <StatusBadge variant="scrub-nurse" dot>
              Nurses
            </StatusBadge>
            <span className="font-clinical text-xs font-semibold text-foreground">
              {staffByRole.NURSE.length}
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <StatusBadge variant="scrub-medtech" dot>
              Lab Technicians
            </StatusBadge>
            <span className="font-clinical text-xs font-semibold text-foreground">
              {staffByRole.LAB_TECHNICIAN.length}
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <StatusBadge variant="scrub-cashier" dot>
              Cashiers
            </StatusBadge>
            <span className="font-clinical text-xs font-semibold text-foreground">
              {staffByRole.CASHIER.length}
            </span>
          </div>
        </BentoPanel>
      </aside>
    </div>
  );
}
