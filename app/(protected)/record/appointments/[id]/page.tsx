import { AppointmentDetails } from "@/components/appointment/appointment-details";
import AppointmentQuickLinks from "@/components/appointment/appointment-quick-links";
import { BillsContainer } from "@/components/appointment/bills-container";
import ChartContainer from "@/components/appointment/chart-container";
import { DiagnosisContainer } from "@/components/appointment/diagnosis-container";
import { PatientDetailsCard } from "@/components/appointment/patient-details-card";
import { PaymentsContainer } from "@/components/appointment/payment-container";
import { VitalSigns } from "@/components/appointment/vital-signs";
import { ClinicalOverview } from "@/components/clinical/clinical-overview";
import MedicalHistoryContainer from "@/components/medical-history-container";
import { getRole } from "@/utils/roles";
import { getAppointmentWithMedicalRecordsById } from "@/utils/services/appointment";
import { getPatientClinicalOverview } from "@/utils/services/medical";
import { auth } from "@clerk/nextjs/server";
import { formatDate } from "date-fns";
import { notFound, redirect } from "next/navigation";

const VALID_CATEGORIES = new Set([
  "overview",
  "charts",
  "appointments",
  "diagnosis",
  "billing",
  "medical-history",
  "payments",
]);

const AppointmentDetailsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) => {
  const { id } = await params;
  const search = await searchParams;
  const rawCategory = search?.category;
  const category =
    typeof rawCategory === "string" && VALID_CATEGORIES.has(rawCategory)
      ? rawCategory
      : "charts";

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

  const canViewDiagnosis = role === "admin" || role === "doctor";
  const canViewBilling = role !== "nurse";
  const canViewOverview =
    role === "admin" ||
    role === "doctor" ||
    role === "nurse" ||
    role === "patient";

  const clinicalOverview =
    category === "overview" && canViewOverview && data.patient_id
      ? await getPatientClinicalOverview(data.patient_id)
      : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-8">
        {category === "overview" &&
          canViewOverview &&
          clinicalOverview &&
          data?.patient && (
          <ClinicalOverview
            patient={{
              name: `${data.patient.first_name} ${data.patient.last_name}`,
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
        )}

        {category === "charts" && data?.patient_id && (
          <ChartContainer id={data.patient_id} />
        )}

        {category === "appointments" && data && (
          <>
            <AppointmentDetails
              id={data.id}
              patient_id={data.patient_id}
              appointment_date={data.appointment_date}
              time={data.time}
              notes={data.note ?? ""}
            />

            <VitalSigns
              id={id}
              patientId={data.patient_id}
              doctorId={data.doctor_id}
            />
          </>
        )}

        {category === "diagnosis" && canViewDiagnosis && data && (
          <DiagnosisContainer
            id={id}
            patientId={data.patient_id}
            doctorId={data.doctor_id}
          />
        )}

        {category === "billing" && canViewBilling && <BillsContainer id={id} />}

        {category === "medical-history" && data?.patient_id && (
          <MedicalHistoryContainer id={id} patientId={data.patient_id} />
        )}

        {category === "payments" && canViewBilling && data?.patient_id && (
          <PaymentsContainer patientId={data.patient_id} />
        )}
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4">
        <AppointmentQuickLinks
          staffId={data?.doctor_id ?? ""}
          patientId={data?.patient_id ?? ""}
        />
        {data?.patient && <PatientDetailsCard data={data.patient} />}
      </aside>
    </div>
  );
};

export default AppointmentDetailsPage;
