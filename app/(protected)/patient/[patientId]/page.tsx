import MedicalHistoryContainer from '@/components/medical-history-container';
import PatientRatingContainer from '@/components/patient-rating-container';
import { ProfileImage } from '@/components/profile-image';
import { Card } from '@/components/ui/card';
import { getPatientFullDataById } from '@/utils/services/patientFetchInfo';
import { auth } from '@clerk/nextjs/server';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { format, formatDate } from 'date-fns';
import Link from 'next/link';
import React from 'react'

interface ParamsProps {
    params: Promise<{ patientId: string }>;
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}
/* eslint-disable */
const PatientProfilePage = async(props: ParamsProps) => {
    const searchParams = await props.searchParams
    const params = await props.params;
    let id = params.patientId;
    let patientId = params.patientId;
    const category = searchParams?.category || "medical-history";

    if (patientId === "self") {
        const {userId} = await auth();
        id = userId!;

    } else id = patientId;


    const {data} = await getPatientFullDataById(id);
       
    const SmallCard = ({ label, value }: { label: string; value: string }) => (
        <div className="min-w-0">
            <span className="block text-xs text-muted-foreground">{label}</span>
            <p className="break-words text-sm font-medium capitalize text-foreground">{value || "—"}</p>
        </div>
    );

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="space-y-6 min-w-0 xl:col-span-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="flex flex-col items-center p-5 text-center shadow-none lg:col-span-4">
            <ProfileImage
              url={data?.img!}
              name={`${data?.first_name} ${data?.last_name}`}
              className="flex h-20 w-20 md:flex"
              textClassName="text-2xl font-semibold"
            />
            <h1 className="mt-3 break-words text-lg font-semibold text-foreground">
              {data?.first_name} {data?.last_name}
            </h1>
            <span className="break-all text-xs text-muted-foreground">{data?.email}</span>

            <div className="mt-4 w-full border-t border-border pt-3">
              <p className="font-clinical text-xl font-semibold text-foreground">
                {data?.totalAppointments ?? 0}
              </p>
              <span className="text-xs text-muted-foreground">Appointments</span>
            </div>
          </Card>

          <Card className="space-y-5 p-5 shadow-none lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SmallCard label="Gender" value={data?.gender?.toLowerCase()!} />
              <SmallCard
                label="Date of Birth"
                value={data?.date_of_birth ? formatDate(data.date_of_birth, "yyyy-MM-dd") : "—"}
              />
              <SmallCard label="Phone Number" value={data?.phone!} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SmallCard label="Marital Status" value={data?.marital_status!} />
              <SmallCard label="Blood Group" value={data?.blood_group!} />
              <SmallCard label="Address" value={data?.address!} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SmallCard label="Emergency Contact" value={data?.emergency_contact_name!} />
              <SmallCard label="Emergency Phone" value={data?.emergency_contact_number!} />
              <SmallCard
                label="Last Visit Date"
                value={data?.lastVisit ? format(data.lastVisit, "yyyy-MM-dd") : "No recorded visit"}
              />
            </div>
          </Card>
        </div>

        <div className="min-w-0">
          {category === "medical-history" && <MedicalHistoryContainer patientId={id!} />}
        </div>
      </div>

      <aside className="space-y-6 min-w-0 xl:col-span-4">
        <Card className="p-5 shadow-none">
          <h2 className="mb-3 text-base font-semibold text-foreground">Quick Links</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              className="rounded-md border border-border bg-surface-subtle px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-accent"
              href={`/record/appointments?id=${id}`}
            >
              Patient&apos;s Appointments
            </Link>
            <Link
              className="rounded-md border border-border bg-surface-subtle px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-accent"
              href="/"
            >
              Dashboard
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
        </Card>

        <PatientRatingContainer id={id!} />
      </aside>
    </div>
  );
}

export default PatientProfilePage