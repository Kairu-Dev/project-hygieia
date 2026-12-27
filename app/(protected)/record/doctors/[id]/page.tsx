import { availableDays } from '@/components/available-doctor';
import RatingContainer from '@/components/doc-rating-container';
import {
  BentoPanel,
  KeyValueGrid,
  KpiStrip,
  PageHeader,
  StatusBadge,
  UserCell,
} from '@/components/primitives';
import RecentAppointments from '@/components/tables/recent-appointments';
import { getDoctorById } from '@/utils/services/doctor';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { format } from 'date-fns';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import {
  Calendar,
  CalendarDots,
  Clock,
  FirstAidKit,
} from '@phosphor-icons/react/dist/ssr';

const DoctorProfile = async (props: { params: Promise<{ id: string }> }) => {
  const params = await props.params;
  const { data, totalAppointment } = await getDoctorById(params?.id);
  /* eslint-disable */

  if (!data) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={data?.name}
        subtitle={data?.address || 'No address provided'}
        badge={
          <StatusBadge variant="scrub-doctor" dot>
            {data?.specialization}
          </StatusBadge>
        }
        actions={
          <Link
            href={`/record/appointments?id=${data?.id}`}
            className="inline-flex min-h-[38px] items-center rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Doctor Appointments
          </Link>
        }
      />

      <KpiStrip
        columns={4}
        items={[
          {
            label: 'Appointments',
            value: totalAppointment,
            icon: <FirstAidKit className="size-4 text-primary" />,
          },
          {
            label: 'Working Days',
            value: data?.working_days?.length ?? 0,
            icon: <CalendarDots className="size-4 text-primary" />,
          },
          {
            label: 'Working Hours',
            value: availableDays({ data: data.working_days }),
            icon: <Clock className="size-4 text-primary" />,
          },
          {
            label: 'Join Date',
            value: format(data?.created_at, 'yyyy-MM-dd'),
            icon: <Calendar className="size-4 text-primary" weight="fill" />,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 space-y-6 xl:col-span-8">
          <BentoPanel title="Clinician Credentials & Contact">
            <div className="space-y-4">
              <UserCell
                name={data?.name}
                meta={`License #${data?.license_number}`}
                avatarUrl={data?.img}
                scrubTone="doctor"
              />
              <KeyValueGrid
                columns={2}
                items={[
                  { label: 'Specialization', value: data?.specialization || '—' },
                  { label: 'Employment Type', value: data?.type || '—' },
                  { label: 'Email', value: data?.email || '—' },
                  { label: 'Phone', value: data?.phone || '—' },
                ]}
              />
            </div>
          </BentoPanel>

          <RecentAppointments data={data?.appointments} />
        </div>

        <aside className="flex flex-col gap-6 xl:col-span-4">
          <BentoPanel title="Quick Links">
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
          </BentoPanel>

          <RatingContainer id={params?.id} />
        </aside>
      </div>
    </div>
  );
};

export default DoctorProfile;
