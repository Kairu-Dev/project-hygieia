import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle,
  Clock,
  Receipt,
  UserCircle,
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
import { PatientCareChecklist } from "@/components/patient/patient-care-checklist";
import { PatientBookingModal } from "@/components/patient/patient-booking-modal";
import { PatientCriticalTier } from "@/components/patient/patient-critical-tier";
import { getPatientDashboardStatistics } from "@/utils/services/patientFetchInfo";

const PatientDashBoard = async () => {
  const user = await currentUser();
  const userId = user?.id ?? "";

  const {
    data,
    appointmentCounts,
    last5Records,
    totalAppointments,
    availableDoctor,
    latestVital,
    activePrescriptions,
    followUpPlan,
    unpaidBillingCount,
    nextAppointment,
  } = await getPatientDashboardStatistics(userId);

  if (user && !data) {
    redirect("/patient/registration/");
  }

  if (!data) return null;

  const hasCompleteProfile = Boolean(
    data.phone &&
      data.blood_group &&
      data.emergency_contact_name &&
      data.emergency_contact_number
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${data.first_name || user?.firstName || "Guest"}`}
        subtitle="Your upcoming visits, health summary, and simple next steps all in one place."
        badge={
          <StatusBadge variant="scrub-patient" dot>
            Care Companion
          </StatusBadge>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/patient/self">
                <UserCircle className="h-4 w-4" aria-hidden="true" />
                Health Summary
              </Link>
            </Button>
            <PatientBookingModal
              doctors={(availableDoctor ?? []).map((doc) => ({
                id: doc.id,
                name: doc.name,
                specialization: doc.specialization,
              }))}
            />
          </>
        }
      />

      <PatientCriticalTier
        nextAppointment={nextAppointment ?? null}
        latestVital={latestVital ?? null}
        unpaidBillingCount={unpaidBillingCount ?? 0}
      />

      <PatientCareChecklist
        nextAppointment={nextAppointment ?? null}
        activePrescriptions={activePrescriptions ?? []}
        followUpPlan={followUpPlan ?? null}
        unpaidBillingCount={unpaidBillingCount ?? 0}
        hasCompleteProfile={hasCompleteProfile}
      />

      <KpiStrip
        items={[
          {
            label: "Total Visits",
            value: totalAppointments ?? 0,
            meta: "All clinic visits on record",
            icon: <CalendarPlus className="h-4 w-4 text-scrub-patient" />,
          },
          {
            label: "Upcoming",
            value:
              (appointmentCounts?.PENDING ?? 0) +
              (appointmentCounts?.SCHEDULED ?? 0),
            meta: "Pending or confirmed visits",
            icon: <Clock className="h-4 w-4 text-status-warning" />,
          },
          {
            label: "Completed",
            value: appointmentCounts?.COMPLETED ?? 0,
            meta: "Finished consultations",
            icon: <CheckCircle className="h-4 w-4 text-status-success" />,
          },
          {
            label: "Unpaid Bills",
            value: unpaidBillingCount ?? 0,
            meta: "Statements awaiting payment",
            icon: <Receipt className="h-4 w-4 text-scrub-cashier" />,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <BentoPanel
            title="Recent Visits"
            subtitle="Your latest appointments and follow-ups"
            divided
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/record/appointments">View All</Link>
              </Button>
            }
          >
            {last5Records && last5Records.length > 0 ? (
              last5Records.map((visit) => (
                <Link
                  key={visit.id}
                  href={`/record/appointments/${visit.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-subtle/50"
                >
                  <UserCell
                    name={visit.doctor?.name ?? "Clinic Physician"}
                    meta={`${visit.type} · ${visit.time}`}
                    avatarUrl={visit.doctor?.img}
                    scrubTone="doctor"
                    size="sm"
                  />
                  <StatusBadge
                    variant={
                      visit.status === "COMPLETED"
                        ? "success"
                        : visit.status === "CANCELLED"
                          ? "danger"
                          : "info"
                    }
                  >
                    {visit.status.replaceAll("_", " ")}
                  </StatusBadge>
                </Link>
              ))
            ) : (
              <div className="p-5">
                <EmptyState
                  title="No visits yet"
                  description="Your booked and completed visits will appear here."
                />
              </div>
            )}
          </BentoPanel>
        </div>

        <aside className="xl:col-span-4">
          <BentoPanel
            title="Doctors Available Today"
            subtitle="Choose a doctor for your next visit"
            divided
          >
            {availableDoctor && availableDoctor.length > 0 ? (
              availableDoctor.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <UserCell
                    name={doc.name}
                    meta={doc.specialization}
                    avatarUrl={doc.img}
                    scrubTone="doctor"
                    size="sm"
                  />
                  <StatusBadge variant="scrub-patient">Open</StatusBadge>
                </div>
              ))
            ) : (
              <div className="p-5">
                <EmptyState
                  title="Check back soon"
                  description="Doctor schedules update daily."
                />
              </div>
            )}
          </BentoPanel>
        </aside>
      </div>
    </div>
  );
};

export default PatientDashBoard;
