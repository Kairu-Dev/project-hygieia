import AvailableDoctors from "@/components/available-doctor";
import { AppointmentChart } from "@/components/charts/appointment-chart";
import { StatSummary } from "@/components/charts/stat-summary";
import { PatientCareChecklist } from "@/components/patient/patient-care-checklist";
import { PatientCriticalTier } from "@/components/patient/patient-critical-tier";
import PatientRatingContainer from "@/components/patient-rating-container";
import StatCard from "@/components/stat-card";
import RecentAppointments from "@/components/tables/recent-appointments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AvailableDoctorProps } from "@/types/data-types";
import { getPatientDashboardStatistics } from "@/utils/services/patientFetchInfo";
import { currentUser } from "@clerk/nextjs/server";
import {
  Briefcase,
  BriefcaseBusiness,
  BriefcaseMedical,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

const PatientDashBoard = async () => {
  const user = await currentUser();
  const userId = user?.id ?? "";

  const {
    data,
    appointmentCounts,
    last5Records,
    totalAppointments,
    availableDoctor,
    monthlyData,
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

  const cardData = [
    {
      title: "Appointments",
      value: totalAppointments ?? 0,
      icon: Briefcase,
      iconClassName: "bg-primary/10 text-primary border-primary/20",
      note: "Total appointments",
      link: "/record/appointments",
    },
    {
      title: "Pending",
      value:
        (appointmentCounts?.PENDING ?? 0) + (appointmentCounts?.SCHEDULED ?? 0),
      icon: BriefcaseBusiness,
      iconClassName:
        "bg-status-warning-subtle text-status-warning-foreground border-status-warning/20",
      note: "Pending & scheduled",
      link: "/record/appointments",
    },
    {
      title: "Completed",
      value: appointmentCounts?.COMPLETED ?? 0,
      icon: BriefcaseMedical,
      iconClassName:
        "bg-status-success-subtle text-status-success-foreground border-status-success/20",
      note: "Completed visits",
      link: "/record/appointments",
    },
    {
      title: "Cancelled",
      value: appointmentCounts?.CANCELLED ?? 0,
      icon: XCircle,
      iconClassName:
        "bg-status-danger-subtle text-status-danger-foreground border-status-danger/20",
      note: "Cancelled appointments",
      link: "/record/appointments",
    },
  ];

  const hasCompleteProfile = Boolean(
    data.phone &&
      data.blood_group &&
      data.emergency_contact_name &&
      data.emergency_contact_number
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Welcome, {data.first_name || user?.firstName}
          </h2>
          <p className="text-sm text-muted-foreground">
            Your health indicators, care plan checklist, and visit history
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-clinical px-2.5 py-1 text-xs">
            {new Date().getFullYear()}
          </Badge>
          <Button variant="outline" size="sm" asChild className="min-h-[44px] sm:min-h-[36px]">
            <Link href="/patient/self">View Profile</Link>
          </Button>
        </div>
      </div>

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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-6 xl:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cardData.map((el) => (
              <StatCard key={el.title} {...el} />
            ))}
          </div>

          <div className="h-[380px] sm:h-[420px]">
            <AppointmentChart data={monthlyData ?? []} />
          </div>

          <RecentAppointments data={last5Records ?? []} />
        </div>

        <aside className="flex flex-col gap-6 xl:col-span-4">
          <div className="h-[380px]">
            <StatSummary
              data={appointmentCounts ?? { PENDING: 0, SCHEDULED: 0, COMPLETED: 0, CANCELLED: 0 }}
              total={totalAppointments ?? 0}
            />
          </div>

          <AvailableDoctors data={(availableDoctor ?? []) as AvailableDoctorProps} />

          <PatientRatingContainer />
        </aside>
      </div>
    </div>
  );
};

export default PatientDashBoard;
