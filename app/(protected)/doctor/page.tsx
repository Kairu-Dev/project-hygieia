import AvailableDoctors from '@/components/available-doctor';
import { AppointmentChart } from '@/components/charts/appointment-chart';
import { StatSummary } from '@/components/charts/stat-summary';
import StatCard from '@/components/stat-card';
import RecentAppointments from '@/components/tables/recent-appointments';
import { Button } from '@/components/ui/button';
import { getDoctorDashboardStatistics } from '@/utils/services/doctor';
import { currentUser } from '@clerk/nextjs/server';
import { BriefcaseBusiness, BriefcaseMedical, User, Users } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

const DoctorDashboard = async () => {
  const user = await currentUser();

  const {
    totalPatient,
    totalNurses,
    totalAppointment,
    appointmentCounts,
    availableDoctors,
    monthlyData,
    last5Records,
  } = await getDoctorDashboardStatistics();

  const cardData = [
    {
      title: 'Patients',
      value: totalPatient ?? 0,
      icon: Users,
      note: 'Total patients',
      link: '/record/patients',
      iconClassName: 'bg-status-info-subtle text-status-info-foreground border-status-info/20',
    },
    {
      title: 'Nurses',
      value: totalNurses ?? 0,
      icon: User,
      note: 'Active nursing staff',
      link: '/record/staffs',
      iconClassName: 'bg-primary/10 text-primary border-primary/20',
    },
    {
      title: 'Appointments',
      value: totalAppointment ?? 0,
      icon: BriefcaseBusiness,
      note: 'Scheduled visits',
      link: '/record/appointments',
      iconClassName: 'bg-status-warning-subtle text-status-warning-foreground border-status-warning/20',
    },
    {
      title: 'Consultations',
      value: appointmentCounts?.COMPLETED ?? 0,
      icon: BriefcaseMedical,
      note: 'Completed consultations',
      link: '/record/appointments',
      iconClassName: 'bg-status-success-subtle text-status-success-foreground border-status-success/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="flex flex-col gap-6 xl:col-span-8">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Welcome, Dr. {user?.firstName}
              </h1>
              <p className="text-sm text-muted-foreground">
                Your patient queue, consultation trends, and clinic schedule
              </p>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link href={`/record/doctors/${user?.id}`}>View Profile</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cardData.map((el) => (
              <StatCard
                key={el.title}
                title={el.title}
                value={el.value}
                icon={el.icon}
                iconClassName={el.iconClassName}
                note={el.note}
                link={el.link}
              />
            ))}
          </div>
        </section>

        <div className="h-[380px] sm:h-[420px]">
          <AppointmentChart data={monthlyData!} />
        </div>

        <RecentAppointments data={last5Records!} />
      </div>

      <aside className="flex flex-col gap-6 xl:col-span-4">
        <div className="h-[380px]">
          <StatSummary data={appointmentCounts} total={totalAppointment!} />
        </div>

        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <AvailableDoctors data={availableDoctors as any} />
      </aside>
    </div>
  );
};

export default DoctorDashboard;