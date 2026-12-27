import { format, formatDate } from "date-fns";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import {
  Flask,
  Heartbeat,
  Pulse,
  Receipt,
} from "@phosphor-icons/react/dist/ssr";
import { ClinicalOverview } from "@/components/clinical/clinical-overview";
import { AddPrescriptionDrawer } from "@/components/clinical/clinical-entry-drawers";
import { AllergyConflictBanner } from "@/components/clinical/allergy-conflict-banner";
import { BodyFindingsPanel } from "@/components/clinical/body-findings-panel";
import db from "@/lib/db";
import MedicalHistoryContainer from "@/components/medical-history-container";
import PatientRatingContainer from "@/components/patient-rating-container";
import {
  BentoPanel,
  EmptyState,
  KeyValueGrid,
  PageHeader,
  StatusBadge,
  WorkspaceTabs,
} from "@/components/primitives";
import { ProfileImage } from "@/components/profile-image";
import { ActivePatientSync } from "@/components/shell/active-patient-sync";
import { Button } from "@/components/ui/button";
import { getRoleHomePath } from "@/lib/routes";
import { calculateAge } from "@/utils";
import { getRole } from "@/utils/roles";
import { getPatientClinicalOverview } from "@/utils/services/medical";
import { getPatientFullDataById } from "@/utils/services/patientFetchInfo";

interface ParamsProps {
  params: Promise<{ patientId: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

const VALID_TABS = new Set([
  "overview",
  "notes-graphs",
  "investigations",
  "invoices",
]);

function normalizeTab(raw: string | string[] | undefined): string {
  const val = typeof raw === "string" ? raw : "overview";
  if (val === "medical-history") return "notes-graphs";
  return VALID_TABS.has(val) ? val : "overview";
}

const PatientProfilePage = async (props: ParamsProps) => {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const patientId = params.patientId;
  const activeTab = normalizeTab(searchParams?.category);

  const [{ userId }, role] = await Promise.all([auth(), getRole()]);
  if (!userId) {
    redirect("/sign-in");
  }

  const id = patientId === "self" ? userId : patientId;
  const isStaff = role === "admin" || role === "doctor" || role === "nurse";
  const canViewInvoices =
    role === "admin" || role === "cashier" || role === "patient";

  if (role === "patient" && id !== userId) {
    redirect("/patient/self");
  }
  if (!isStaff && !(role === "patient" && id === userId)) {
    redirect(getRoleHomePath(role));
  }
  if (!id) {
    notFound();
  }

  const isPrescriber = role === "doctor" || role === "admin";
  const [{ data }, clinicalOverview, latestMedicalRecord] = await Promise.all([
    getPatientFullDataById(id),
    getPatientClinicalOverview(id),
    isPrescriber
      ? db.medicalRecords.findFirst({
          where: { patient_id: id },
          orderBy: { created_at: "desc" },
          select: { id: true, doctor_id: true },
        })
      : Promise.resolve(null),
  ]);

  if (!data) {
    notFound();
  }

  const patientName = `${data.first_name} ${data.last_name}`;
  const ageSex = `${calculateAge(data.date_of_birth)}${data.gender?.[0] ? ` · ${data.gender[0]}` : ""}`;

  const structuredRx = clinicalOverview.structuredPrescriptions ?? [];
  const structuredLabs = clinicalOverview.structuredLabs ?? [];
  const bodyFindings = clinicalOverview.bodyFindings ?? [];
  const diagnoses = clinicalOverview.diagnoses ?? [];
  const invoices = clinicalOverview.invoices ?? [];

  return (
    <div className="space-y-6">
      <ActivePatientSync
        id={id}
        fullName={patientName}
        mrn={`MRN-${id.slice(-6).toUpperCase()}`}
        ageSex={ageSex}
        allergies={data.allergies}
      />

      <PageHeader
        title={patientName}
        subtitle={`DOB ${formatDate(data.date_of_birth, "yyyy-MM-dd")} · ${data.gender} · Blood Group ${data.blood_group || "—"}`}
        badge={
          <StatusBadge variant={isStaff ? "info" : "scrub-patient"} dot>
            {isStaff ? "ASCLEPIUS Chart" : "Health Summary"}
          </StatusBadge>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/record/appointments?id=${id}`}>
                Appointments
              </Link>
            </Button>
            {patientId === "self" ? (
              <Button size="sm" asChild>
                <Link href="/patient/registration">Edit Profile</Link>
              </Button>
            ) : null}
          </>
        }
      />

      <AllergyConflictBanner allergies={data.allergies} />

      <WorkspaceTabs
        activeTab={activeTab}
        ariaLabel="Patient chart sections"
        tabs={[
          {
            id: "overview",
            label: "Overview",
            href: "?category=overview",
            icon: <Heartbeat className="h-4 w-4" />,
          },
          {
            id: "notes-graphs",
            label: "Notes & Graphs",
            href: "?category=notes-graphs",
            count: diagnoses.length || undefined,
            icon: <Pulse className="h-4 w-4" />,
          },
          {
            id: "investigations",
            label: "Investigations",
            href: "?category=investigations",
            count: structuredLabs.length || undefined,
            icon: <Flask className="h-4 w-4" />,
          },
          {
            id: "invoices",
            label: "Invoices",
            href: "?category=invoices",
            count: canViewInvoices ? invoices.length || undefined : undefined,
            disabled: !canViewInvoices,
            icon: <Receipt className="h-4 w-4" />,
          },
        ]}
      />

      {activeTab === "overview" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <BentoPanel
                title="24-Hour Structured Prescriptions"
                subtitle="Active dose slots synced from clinician orders"
                actions={
                  isPrescriber && latestMedicalRecord ? (
                    <AddPrescriptionDrawer
                      patientId={id}
                      doctorId={latestMedicalRecord.doctor_id}
                      medicalId={latestMedicalRecord.id}
                    />
                  ) : undefined
                }
                divided
              >
                {structuredRx.length > 0 ? (
                  structuredRx.map((rx) => (
                    <div
                      key={rx.id}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {rx.drugName}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {rx.dosage}
                            {rx.route ? ` (${rx.route})` : ""}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Prescribed by {rx.doctorName}
                          {rx.durationDays ? ` · ${rx.durationDays} days` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {rx.morning ? <StatusBadge variant="warning">AM</StatusBadge> : null}
                        {rx.afternoon ? <StatusBadge variant="info">Noon</StatusBadge> : null}
                        {rx.evening ? <StatusBadge variant="scrub-doctor">PM</StatusBadge> : null}
                        {rx.night ? <StatusBadge variant="neutral">Night</StatusBadge> : null}
                        {rx.prn ? <StatusBadge variant="danger">PRN</StatusBadge> : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No structured prescriptions yet"
                      description="Structured 24-hour medication cards will appear here once ordered."
                    />
                  </div>
                )}
              </BentoPanel>

              <BodyFindingsPanel
                patientId={id}
                findings={bodyFindings}
                canEdit={isStaff}
              />
            </div>

            <aside className="space-y-6 xl:col-span-4">
              <BentoPanel title="Patient Identity" bodyClassName="space-y-4">
                <div className="flex flex-col items-center text-center">
                  <ProfileImage
                    url={data.img ?? undefined}
                    name={patientName}
                    className="flex h-20 w-20 md:flex"
                    textClassName="text-2xl font-semibold"
                  />
                  <h2 className="mt-3 text-base font-semibold text-foreground">
                    {patientName}
                  </h2>
                  <p className="break-all text-xs text-muted-foreground">
                    {data.email}
                  </p>
                </div>
                <KeyValueGrid
                  columns={2}
                  items={[
                    { label: "Total Visits", value: String(data.totalAppointments ?? 0) },
                    { label: "Blood Group", value: data.blood_group || "—" },
                    { label: "Phone", value: data.phone || "—" },
                    {
                      label: "Last Visit",
                      value: data.lastVisit
                        ? format(data.lastVisit, "MMM d, yyyy")
                        : "None",
                    },
                  ]}
                />
              </BentoPanel>

              <BentoPanel
                title="Active Diagnoses & ICD-10"
                subtitle="Problem list tracked across encounters"
                divided
              >
                {diagnoses.length > 0 ? (
                  diagnoses.slice(0, 6).map((d) => (
                    <div key={d.id} className="space-y-1 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {d.diagnosis}
                        </p>
                        {d.icd10Code ? (
                          <StatusBadge variant="neutral">
                            <span className="font-clinical">{d.icd10Code}</span>
                          </StatusBadge>
                        ) : null}
                        <StatusBadge
                          variant={
                            d.status === "RESOLVED"
                              ? "success"
                              : d.status === "CHRONIC"
                                ? "warning"
                                : "info"
                          }
                        >
                          {d.status}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {d.doctorName} · {d.createdAt}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No diagnoses logged"
                      description="Documented ICD-10 problems will appear here."
                    />
                  </div>
                )}
              </BentoPanel>
            </aside>
          </div>

          <ClinicalOverview
            patient={{
              name: patientName,
              gender: data.gender,
              dateOfBirth: data.date_of_birth
                ? formatDate(data.date_of_birth, "yyyy-MM-dd")
                : null,
              bloodGroup: data.blood_group,
              allergies: data.allergies,
              medicalConditions: data.medical_conditions,
              lastVisit: data.lastVisit
                ? format(data.lastVisit, "MMM d, yyyy")
                : null,
            }}
            overview={clinicalOverview}
          />
        </div>
      ) : null}

      {activeTab === "notes-graphs" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="min-w-0 space-y-6 xl:col-span-8">
            <MedicalHistoryContainer patientId={id} />
          </div>
          <aside className="min-w-0 space-y-6 xl:col-span-4">
            <PatientRatingContainer id={id} />
          </aside>
        </div>
      ) : null}

      {activeTab === "investigations" ? (
        <BentoPanel
          title="Laboratory & Diagnostic Investigations"
          subtitle="Structured results with reference norm bounds and urgency flags"
          icon={<Flask className="h-4 w-4 text-scrub-medtech" />}
          bodyClassName="p-0"
        >
          {structuredLabs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle/60 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Test Panel</th>
                    <th className="px-4 py-3 font-medium">Result</th>
                    <th className="px-4 py-3 font-medium">Norm Range</th>
                    <th className="px-4 py-3 font-medium">Urgency</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {structuredLabs.map((lab) => (
                    <tr key={lab.id} className="hover:bg-surface-subtle/40">
                      <td className="px-5 py-3 font-medium text-foreground">
                        {lab.name}
                      </td>
                      <td className="px-4 py-3 font-clinical font-semibold text-foreground">
                        {lab.result || "Pending"}
                        {lab.unit ? ` ${lab.unit}` : ""}
                      </td>
                      <td className="px-4 py-3 font-clinical text-xs text-muted-foreground">
                        {lab.normMin != null && lab.normMax != null
                          ? `${lab.normMin}–${lab.normMax}${lab.unit ? ` ${lab.unit}` : ""}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          variant={
                            lab.urgency === "STAT"
                              ? "danger"
                              : lab.urgency === "URGENT"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {lab.urgency}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          variant={
                            lab.isFlagged
                              ? "danger"
                              : lab.status === "COMPLETED"
                                ? "success"
                                : "info"
                          }
                        >
                          {lab.isFlagged ? "FLAGGED" : lab.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 font-clinical text-xs text-muted-foreground">
                        {lab.testDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No lab investigations yet"
                description="Ordered diagnostic panels and reference ranges will appear here."
              />
            </div>
          )}
        </BentoPanel>
      ) : null}

      {activeTab === "invoices" && canViewInvoices ? (
        <BentoPanel
          title="Patient Invoices & e-SOA History"
          subtitle="Billing records denominated in Philippine Peso (₱)"
          icon={<Receipt className="h-4 w-4 text-scrub-cashier" />}
          bodyClassName="p-0"
        >
          {invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle/60 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Invoice / e-SOA</th>
                    <th className="px-4 py-3 font-medium">Total (₱)</th>
                    <th className="px-4 py-3 font-medium">Paid (₱)</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-surface-subtle/40">
                      <td className="px-5 py-3 font-medium text-foreground">
                        <Link
                          href={`/record/payments/${inv.id}`}
                          className="text-primary hover:underline"
                        >
                          {inv.soaNumber || `INV-${inv.id}`}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-clinical font-semibold">
                        ₱{inv.totalAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 font-clinical text-muted-foreground">
                        ₱{inv.amountPaid.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {inv.paymentMethod}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          variant={
                            inv.status === "PAID"
                              ? "success"
                              : inv.status === "PART"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {inv.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 font-clinical text-xs text-muted-foreground">
                        {inv.billDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No invoices recorded"
                description="Itemized clinic invoices and receipts will appear here."
              />
            </div>
          )}
        </BentoPanel>
      ) : null}
    </div>
  );
};

export default PatientProfilePage;
