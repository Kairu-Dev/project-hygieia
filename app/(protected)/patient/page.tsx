
import AvailableDoctors from '@/components/available-doctor';
import { AppointmentChart } from '@/components/charts/appointment-chart';
import { StatSummary } from '@/components/charts/stat-summary';
import PatientRatingContainer from '@/components/patient-rating-container';
import StatCard from '@/components/stat-card';
import RecentAppointments from '@/components/tables/recent-appointments';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AvailableDoctorProps } from '@/types/data-types';
import { getPatientDashboardStatistics } from '@/utils/services/patientFetchInfo';
import { currentUser } from '@clerk/nextjs/server';
import { Briefcase, BriefcaseBusiness, BriefcaseMedical, XCircle } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import React from 'react';

const PatientDashBoard = async () => {
  const user = await currentUser();

  /* eslint-disable */
  const { data, appointmentCounts, last5Records, totalAppointments, availableDoctor, monthlyData } =
    await getPatientDashboardStatistics(user?.id!);

  if (user && !data) {
    redirect('/patient/registration/');
  }

  if (!data) return null;

  const cardData = [
    {
      title: 'Appointments',
      value: totalAppointments ?? 0,
      icon: Briefcase,
      iconClassName: 'bg-primary/10 text-primary border-primary/20',
      note: 'Total appointments',
      link: '/record/appointments',
    },
    {
      title: 'Pending',
      value: (appointmentCounts?.PENDING ?? 0) + (appointmentCounts?.SCHEDULED ?? 0),
      icon: BriefcaseBusiness,
      iconClassName: 'bg-status-warning-subtle text-status-warning-foreground border-status-warning/20',
      note: 'Pending & scheduled',
      link: '/record/appointments',
    },
    {
      title: 'Completed',
      value: appointmentCounts?.COMPLETED ?? 0,
      icon: BriefcaseMedical,
      iconClassName: 'bg-status-success-subtle text-status-success-foreground border-status-success/20',
      note: 'Completed visits',
      link: '/record/appointments',
    },
    {
      title: 'Cancelled',
      value: appointmentCounts?.CANCELLED ?? 0,
      icon: XCircle,
      iconClassName: 'bg-status-danger-subtle text-status-danger-foreground border-status-danger/20',
      note: 'Cancelled appointments',
      link: '/record/appointments',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="flex flex-col gap-6 xl:col-span-8">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Welcome, {data?.first_name || user?.firstName}
              </h1>
              <p className="text-sm text-muted-foreground">
                Track your appointments, available physicians, and care history
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-clinical px-2.5 py-1 text-xs">
                {new Date().getFullYear()}
              </Badge>
              <Button variant="outline" size="sm" asChild>
                <Link href="/patient/self">View Profile</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cardData.map((el) => (
              <StatCard key={el.title} {...el} />
            ))}
          </div>
        </section>

        <div className="h-[380px] sm:h-[420px]">
          <AppointmentChart data={monthlyData} />
        </div>

        <RecentAppointments data={last5Records} />
      </div>

      <aside className="flex flex-col gap-6 xl:col-span-4">
        <div className="h-[380px]">
          <StatSummary data={appointmentCounts} total={totalAppointments} />
        </div>

        <AvailableDoctors data={availableDoctor as AvailableDoctorProps} />

        <PatientRatingContainer />
      </aside>
    </div>
  );
};

export default PatientDashBoard;