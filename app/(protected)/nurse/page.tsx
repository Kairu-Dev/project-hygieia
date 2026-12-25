
import AvailableNurses from '@/components/available-nurses';
import { AppointmentChart } from '@/components/charts/appointment-chart';
import { StatSummary } from '@/components/charts/stat-summary';
import StatCard from '@/components/stat-card';
import RecentAppointments from '@/components/tables/recent-appointments';
import { Badge } from '@/components/ui/badge';
import { getStaffDashboardStatistics } from '@/utils/services/staff';
import { currentUser } from '@clerk/nextjs/server';
import { BriefcaseBusiness, BriefcaseMedical, User, Users } from 'lucide-react';
import React from 'react';

const StaffDashboard = async () => {
  const user = await currentUser();

  const {
    totalPatient,
    totalNurses,
    appointmentCounts,
    totalAppointments,
    monthlyData,
    last5Records,
    availableNurses,
  } = await getStaffDashboardStatistics();

  const cardData = [
    {
      title: 'Patients',
      value: totalPatient ?? 0,
      icon: Users,
      note: 'Registered patients',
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
      value: totalAppointments ?? 0,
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
                Welcome, Nurse {user?.firstName}
              </h1>
              <p className="text-sm text-muted-foreground">
                Intake triage queue, daily appointments, and nursing roster
              </p>
            </div>
            <Badge variant="outline" className="font-clinical px-2.5 py-1 text-xs">
              {new Date().getFullYear()}
            </Badge>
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
          <StatSummary data={appointmentCounts} total={totalAppointments!} />
        </div>

        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <AvailableNurses data={availableNurses as any} />
      </aside>
    </div>
  );
};

export default StaffDashboard;