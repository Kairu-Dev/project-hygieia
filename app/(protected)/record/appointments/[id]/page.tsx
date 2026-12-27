import { auth } from "@clerk/nextjs/server";
import { formatDate } from "date-fns";
import { notFound, redirect } from "next/navigation";
import {
  ClipboardText,
  Heartbeat,
  Receipt,
  Stethoscope,
} from "@phosphor-icons/react/dist/ssr";
import { AppointmentDetails } from "@/components/appointment/appointment-details";
import { BillsContainer } from "@/components/appointment/bills-container";
import ChartContainer from "@/components/appointment/chart-container";
import { DiagnosisContainer } from "@/components/appointment/diagnosis-container";
import { EncounterHeader } from "@/components/appointment/encounter-header";
import { PatientDetailsCard } from "@/components/appointment/patient-details-card";
import { PaymentsContainer } from "@/components/appointment/payment-container";
import { VitalSigns } from "@/components/appointment/vital-signs";
import { AllergyConflictBanner } from "@/components/clinical/allergy-conflict-banner";
import { AddPrescriptionDrawer } from "@/components/clinical/clinical-entry-drawers";
import { ClinicalOverview } from "@/components/clinical/clinical-overview";
import MedicalHistoryContainer from "@/components/medical-history-container";
import { WorkspaceTabs } from "@/components/primitives";
import { ActivePatientSync } from "@/components/shell/active-patient-sync";
import { calculateAge } from "@/utils";
import { getRole } from "@/utils/roles";
import { getAppointmentWithMedicalRecordsById } from "@/utils/services/appointment";
import { getPatientClinicalOverview } from "@/utils/services/medical";

export type EncounterTabId = "summary" | "vitals" | "diagnosis" | "billing";

function mapLegacyCategoryToTab(raw: string | string[] | undefined): EncounterTabId {
  const val = typeof raw === "string" ? raw : "summary";
  switch (val) {
    case "summary":
    case "overview":
      return "summary";
    case "vitals":
    case "charts":
    case "appointments":
      return "vitals";
    case "diagnosis":
    case "medical-history":
      return "diagnosis";
    case "billing":
    case "payments":
      return "billing";
    default:
      return "summary";
  }
}

const AppointmentDetailsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) => {
  const { id } = await params;
  const search = await searchParams;
  const activeTab = mapLegacyCategoryToTab(search?.category);

  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  const [{ userId }, role, { data }] = await Promise.all([
    auth(),
    getRole(),
    getAppointmentWithMedicalRecordsById(numericId),
  ]);

  if (!userId) {
    redirect("/sign-in");
  }

  if (!data) {
    notFound();
  }

  if (role === "patient" && data.patient_id !== userId) {
    redirect("/patient");
  }

  const canViewClinicalOverview =
    role === "admin" || role === "doctor" || role === "nurse" || role === "patient";
  const canViewVitals = canViewClinicalOverview;
  const canViewHistory = canViewClinicalOverview;
  const canViewDiagnosis = role === "admin" || role === "doctor";
  const canViewBilling = role !== "nurse";
  const patientName = data.patient
    ? `${data.patient.first_name} ${data.patient.last_name}`
    : "Patient";
  const ageSex = data.patient
    ? `${calculateAge(data.patient.date_of_birth)}${data.patient.gender?.[0] ? ` · ${data.patient.gender[0]}` : ""}`
    : undefined;

  const clinicalOverview =
    activeTab === "summary" && canViewClinicalOverview && data.patient_id
      ? await getPatientClinicalOverview(data.patient_id)
      : null;

  return (
    <div className="space-y-6">
      {data.patient ? (
        <ActivePatientSync
          id={data.patient_id}
          fullName={patientName}
          mrn={`MRN-${data.patient_id.slice(-6).toUpperCase()}`}
          ageSex={ageSex}
          allergies={data.patient.allergies}
        />
      ) : null}

      <EncounterHeader
        appointmentId={data.id}
        patientId={data.patient_id}
        patientName={patientName}
        doctorName={data.doctor?.name ?? "Assigned Physician"}
        appointmentType={data.type}
        time={data.time}
        status={data.status}
        priorityLevel={data.priority_level ?? "NORMAL"}
        role={role}
      />

      <AllergyConflictBanner allergies={data.patient?.allergies} />

      <WorkspaceTabs
        activeTab={activeTab}
        ariaLabel="Encounter workspace sections"
        tabs={[
          {
            id: "summary",
            label: "Summary",
            href: "?category=summary",
            icon: <ClipboardText className="h-4 w-4" />,
          },
          {
            id: "vitals",
            label: "Vitals",
            href: "?category=vitals",
            disabled: !canViewVitals,
            icon: <Heartbeat className="h-4 w-4" />,
          },
          {
            id: "diagnosis",
            label: "Diagnosis",
            href: "?category=diagnosis",
            disabled: !canViewHistory,
            icon: <Stethoscope className="h-4 w-4" />,
          },
          {
            id: "billing",
            label: "Billing",
            href: "?category=billing",
            disabled: !canViewBilling,
            icon: <Receipt className="h-4 w-4" />,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {activeTab === "summary" ? (
            <>
              <AppointmentDetails
                id={data.id}
                patient_id={data.patient_id}
                appointment_date={data.appointment_date}
                time={data.time}
                notes={data.note ?? ""}
              />
              {clinicalOverview && data.patient ? (
                <ClinicalOverview
                  patient={{
                    name: patientName,
                    gender: data.patient.gender,
                    dateOfBirth: data.patient.date_of_birth
                      ? formatDate(data.patient.date_of_birth, "yyyy-MM-dd")
                      : null,
                    bloodGroup: data.patient.blood_group,
                    allergies: data.patient.allergies,
                    medicalConditions: data.patient.medical_conditions,
                    lastVisit: data.appointment_date
                      ? formatDate(data.appointment_date, "MMM d, yyyy")
                      : null,
                  }}
                  overview={clinicalOverview}
                />
              ) : null}
            </>
          ) : null}

          {activeTab === "vitals" && canViewVitals ? (
            <>
              <VitalSigns
                id={id}
                patientId={data.patient_id}
                doctorId={data.doctor_id}
              />
              <ChartContainer id={data.patient_id} />
            </>
          ) : null}

          {activeTab === "diagnosis" && canViewHistory ? (
            <>
              {canViewDiagnosis ? (
                <>
                  {data.medical?.[0]?.id ? (
                    <div className="flex justify-end">
                      <AddPrescriptionDrawer
                        patientId={data.patient_id}
                        doctorId={data.doctor_id}
                        medicalId={data.medical[0].id}
                      />
                    </div>
                  ) : null}
                  <DiagnosisContainer
                    id={id}
                    patientId={data.patient_id}
                    doctorId={data.doctor_id}
                  />
                </>
              ) : null}
              <MedicalHistoryContainer id={id} patientId={data.patient_id} />
            </>
          ) : null}

          {activeTab === "billing" && canViewBilling ? (
            <>
              <BillsContainer id={id} />
              <PaymentsContainer patientId={data.patient_id} />
            </>
          ) : null}
        </div>

        <aside className="flex flex-col gap-6 lg:col-span-4">
          {data.patient ? <PatientDetailsCard data={data.patient} /> : null}
        </aside>
      </div>
    </div>
  );
};

export default AppointmentDetailsPage;
