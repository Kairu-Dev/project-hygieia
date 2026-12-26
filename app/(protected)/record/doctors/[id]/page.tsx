import { availableDays } from '@/components/available-doctor';
import RatingContainer from '@/components/doc-rating-container';
import { ProfileImage } from '@/components/profile-image';
import RecentAppointments from '@/components/tables/recent-appointments';
import { getDoctorById } from '@/utils/services/doctor'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { format } from 'date-fns';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react'

import { BsCalendarDateFill, BsPersonWorkspace } from "react-icons/bs";
import { FaBriefcaseMedical, FaCalendarDays } from "react-icons/fa6";
import { IoTimeSharp } from "react-icons/io5";
import { MdEmail, MdOutlineLocalPhone } from "react-icons/md";

const DoctorProfile = async(props: {params: Promise <{id: string}>}) => {
    const params = await props.params;
    const {data, totalAppointment } = await getDoctorById(params?.id);
    /* eslint-disable */

    if (!data) notFound();

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="min-w-0 space-y-6 xl:col-span-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-lg border border-border bg-card p-5 lg:col-span-7">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <ProfileImage
                url={data?.img!}
                name={data?.name}
                className="flex h-20 w-20 shrink-0 md:flex"
                bgColor={data?.colorCode!}
                textClassName="text-2xl font-semibold"
              />
              <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <h1 className="break-words text-xl font-semibold text-foreground">
                    {data?.name}
                  </h1>
                  <p className="mt-0.5 break-words text-sm text-muted-foreground">
                    {data?.address || 'No address provided'}
                  </p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                    <span className="text-xs text-muted-foreground">License #:</span>
                    <span className="font-clinical text-xs font-medium text-foreground">
                      {data?.license_number}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center justify-center gap-2 text-foreground sm:justify-start">
                      <FaBriefcaseMedical className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="truncate capitalize">{data?.specialization}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-foreground sm:justify-start">
                      <BsPersonWorkspace className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="truncate capitalize">{data?.type}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-muted-foreground sm:col-span-2 sm:justify-start">
                      <MdEmail className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="break-all text-xs sm:text-sm">{data?.email}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-muted-foreground sm:col-span-2 sm:justify-start">
                      <MdOutlineLocalPhone className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="font-clinical text-xs sm:text-sm">{data?.phone}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-4 text-center">
              <FaBriefcaseMedical className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="font-clinical text-xl font-semibold text-foreground">{totalAppointment}</p>
              <span className="text-xs text-muted-foreground">Appointments</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-4 text-center">
              <FaCalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="font-clinical text-xl font-semibold text-foreground">{data?.working_days?.length}</p>
              <span className="text-xs text-muted-foreground">Working Days</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-4 text-center">
              <IoTimeSharp className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="font-clinical text-sm font-semibold text-foreground">{availableDays({ data: data.working_days })}</p>
              <span className="text-xs text-muted-foreground">Working Hours</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-4 text-center">
              <BsCalendarDateFill className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="font-clinical text-sm font-semibold text-foreground">{format(data?.created_at, 'yyyy-MM-dd')}</p>
              <span className="text-xs text-muted-foreground">Join Date</span>
            </div>
          </div>
        </div>

        <RecentAppointments data={data?.appointments} />
      </div>

      <aside className="flex flex-col gap-6 xl:col-span-4">
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-3 text-base font-semibold text-foreground">Quick Links</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/record/appointments?id=${data?.id}`}
              className="w-full rounded-md border border-border bg-surface-subtle px-3 py-2 text-center text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Doctor Appointments
            </Link>
            <VisuallyHidden>
              <Link href="#">Apply for Leave</Link>
            </VisuallyHidden>
          </div>
        </div>

        <RatingContainer id={params?.id} />
      </aside>
    </div>
  );
}

export default DoctorProfile