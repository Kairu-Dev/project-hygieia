import { ClinicalOverview } from "@/components/clinical/clinical-overview";
import MedicalHistoryContainer from "@/components/medical-history-container";
import PatientRatingContainer from "@/components/patient-rating-container";
import { ProfileImage } from "@/components/profile-image";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getRole } from "@/utils/roles";
import { getPatientClinicalOverview } from "@/utils/services/medical";
import { getPatientFullDataById } from "@/utils/services/patientFetchInfo";
import { auth } from "@clerk/nextjs/server";
import { format, formatDate } from "date-fns";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

interface ParamsProps {
  params: Promise<{ patientId: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

function SmallCard({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <span className="block text-xs text-muted-foreground">{label}</span>
      <p className="break-words text-sm font-medium capitalize text-foreground">
        {value || "—"}
      </p>
    </div>
  );
}

const PatientProfilePage = async (props: ParamsProps) => {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const patientId = params.patientId;
  const rawCategory = searchParams?.category;
  const category =
    typeof rawCategory === "string" ? rawCategory : "overview";

  const [{ userId }, role] = await Promise.all([auth(), getRole()]);
  if (!userId) {
    redirect("/sign-in");
  }

  const id = patientId === "self" ? userId : patientId;
  if (role === "patient" && id !== userId) {
    redirect("/patient/self");
  }
  if (!id) {
    notFound();
  }

  const [{ data }, clinicalOverview] = await Promise.all([
    getPatientFullDataById(id),
    category === "overview" ? getPatientClinicalOverview(id) : Promise.resolve(null),
  ]);

  if (!data) {
    notFound();
  }

  const patientName = data
    ? `${data.first_name} ${data.last_name}`
    : "Patient Profile";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div
          role="tablist"
          aria-label="Patient clinical views"
          className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5 text-sm"
        >
          <Link
            role="tab"
            aria-selected={category === "overview"}
            href="?category=overview"
            className={cn(
              "rounded px-3.5 py-1.5 font-medium transition-colors",
              category === "overview"
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Overview
          </Link>
          <Link
            role="tab"
            aria-selected={category === "medical-history"}
            href="?category=medical-history"
            className={cn(
              "rounded px-3.5 py-1.5 font-medium transition-colors",
              category === "medical-history"
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Medical History
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            className="rounded-md border border-border bg-surface-subtle px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-accent"
            href={`/record/appointments?id=${id}`}
          >
            Patient&apos;s Appointments
          </Link>
          {patientId === "self" && (
            <Link
              className="rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 font-medium text-primary transition-colors hover:bg-primary/15"
              href="/patient/registration"
            >
              Edit Profile Information
            </Link>
          )}
        </div>
      </div>

      {category === "overview" && clinicalOverview ? (
        <ClinicalOverview
          patient={{
            name: patientName,
            gender: data?.gender,
            dateOfBirth: data?.date_of_birth
              ? formatDate(data.date_of_birth, "yyyy-MM-dd")
              : null,
            bloodGroup: data?.blood_group,
            allergies: data?.allergies,
            medicalConditions: data?.medical_conditions,
            lastVisit: data?.lastVisit
              ? format(data.lastVisit, "MMM d, yyyy")
              : null,
          }}
          overview={clinicalOverview}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="min-w-0 space-y-6 xl:col-span-8">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="flex flex-col items-center p-5 text-center shadow-none lg:col-span-4">
                <ProfileImage
                  url={data?.img ?? undefined}
                  name={patientName}
                  className="flex h-20 w-20 md:flex"
                  textClassName="text-2xl font-semibold"
                />
                <h2 className="mt-3 break-words text-lg font-semibold text-foreground">
                  {patientName}
                </h2>
                <span className="break-all text-xs text-muted-foreground">
                  {data?.email}
                </span>

                <div className="mt-4 w-full border-t border-border pt-3">
                  <p className="font-clinical text-xl font-semibold text-foreground">
                    {data?.totalAppointments ?? 0}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    Appointments
                  </span>
                </div>
              </Card>

              <Card className="space-y-5 p-5 shadow-none lg:col-span-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <SmallCard label="Gender" value={data?.gender?.toLowerCase()} />
                  <SmallCard
                    label="Date of Birth"
                    value={
                      data?.date_of_birth
                        ? formatDate(data.date_of_birth, "yyyy-MM-dd")
                        : "—"
                    }
                  />
                  <SmallCard label="Phone Number" value={data?.phone} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <SmallCard label="Marital Status" value={data?.marital_status} />
                  <SmallCard label="Blood Group" value={data?.blood_group} />
                  <SmallCard label="Address" value={data?.address} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <SmallCard
                    label="Emergency Contact"
                    value={data?.emergency_contact_name}
                  />
                  <SmallCard
                    label="Emergency Phone"
                    value={data?.emergency_contact_number}
                  />
                  <SmallCard
                    label="Last Visit Date"
                    value={
                      data?.lastVisit
                        ? format(data.lastVisit, "yyyy-MM-dd")
                        : "No recorded visit"
                    }
                  />
                </div>
              </Card>
            </div>

            <div className="min-w-0">
              <MedicalHistoryContainer patientId={id} />
            </div>
          </div>

          <aside className="min-w-0 space-y-6 xl:col-span-4">
            <PatientRatingContainer id={id} />
          </aside>
        </div>
      )}
    </div>
  );
};

export default PatientProfilePage;
