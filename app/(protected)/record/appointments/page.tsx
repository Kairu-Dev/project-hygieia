/* eslint-disable */
import { AppointmentActionOptions } from '@/components/appointment-actions-options';
import AppointmentContainer from '@/components/appointment-container';
import AppointmentStatusIndicator from '@/components/appointment-status-indicator';
import AppointmentPriorityIndicator from '@/components/AppointmentPriorityIndicator';
import { Pagination } from '@/components/pagination';
import AdvancedSearchInput from '@/components/advanced-search-input';
import {
  DataTableShell,
  EmptyState,
  PageHeader,
  StatusBadge,
  UserCell,
} from '@/components/primitives';
import { Table } from '@/components/tables/table';
import ViewAppointment from '@/components/view-appointments';
import { checkRole, getRole } from '@/utils/roles';
import { getPatientAppointments } from '@/utils/services/appointment';
import { DATA_LIMIT } from '@/utils/setting';
import { auth } from '@clerk/nextjs/server';
import { PriorityLevel } from '@prisma/client';
import { formatDate } from 'date-fns';
import {
  Calendar,
  FileBarChart,
  Filter,
  X,
} from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'Patient', key: 'name' },
  { header: 'Scheduled Date', key: 'appointment_date', className: 'hidden md:table-cell' },
  { header: 'Time', key: 'time', className: 'hidden md:table-cell' },
  { header: 'Doctor', key: 'doctor', className: 'hidden md:table-cell' },
  { header: 'Status', key: 'status', className: 'hidden xl:table-cell' },
  { header: 'Priority', key: 'priority', className: 'hidden lg:table-cell' },
  { header: 'Actions', key: 'action' },
];

interface DataProps {
  id: number;
  patient_id: string;
  doctor_id: string;
  appointment_date: Date;
  time: string;
  status: any;
  type: string;
  priority_level: PriorityLevel;
  priority_score: number;
  priority_override: boolean;
  booked_by?: string | null;
  patient: {
    id: string;
    first_name: string;
    last_name: string;
    phone: string;
    gender: string;
    img: string | null;
    date_of_birth: Date;
    colorCode: string | null;
  };
  doctor: {
    id: string;
    name: string;
    specialization: string;
    colorCode: string | null;
    img: string | null;
  };
  bookedByStaff?: {
    id: string;
    name: string;
    role: string;
  } | null;
}

type PriorityCountsType = {
  [key in PriorityLevel]?: number;
};

const Appointments = async (props: {
  searchParams?: Promise<{ [key: string]: string | undefined }>;
}) => {
  const searchParams = await props.searchParams;
  const userRole = await getRole();
  const { userId } = await auth();
  const isPatient = await checkRole('PATIENT');
  const isAdmin = await checkRole('ADMIN');

  const page = (searchParams?.p || '1') as string;
  const searchQuery = searchParams?.q || '';
  const fromQuery = searchParams?.from || '';
  const doctorQuery = searchParams?.doctor || '';
  const statusQuery = searchParams?.status || '';
  const priorityQuery = searchParams?.priority || '';
  const dateQuery = searchParams?.date || '';
  const timeQuery = searchParams?.time || '';
  const typeQuery = searchParams?.type || '';
  const id = searchParams?.id || undefined;

  let queryId = undefined;
  if (userRole === 'admin') {
    queryId = id;
  } else if (userRole === 'doctor') {
    queryId = id || userId;
  } else if (userRole === 'patient') {
    queryId = userId;
  } else if (userRole === 'nurse') {
    queryId = id;
  }

  const filters = {
    status: statusQuery,
    priority: priorityQuery,
    date: dateQuery,
    time: timeQuery,
    type: typeQuery,
    from: fromQuery,
    doctor: doctorQuery,
  };

  const cleanFilters = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value && value.trim() !== '')
  );

  const response = await getPatientAppointments({
    page,
    search: searchQuery,
    id: queryId!,
    filters: cleanFilters,
  });

  const data = response.data || [];
  const totalPages = response.totalPages || 0;
  const totalRecord = response.totalRecord || 0;
  const currentPage = response.currentPage || 1;

  const priorityCounts: PriorityCountsType = data.reduce(
    (acc: PriorityCountsType, item: DataProps) => {
      const level = item.priority_level;
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    },
    {}
  );

  const hasActiveFilters =
    Object.values(cleanFilters).some((value) => value && value.trim() !== '') ||
    searchQuery.trim() !== '';

  const activeFilters = [
    { key: 'Search', value: searchQuery },
    { key: 'Patient', value: fromQuery },
    { key: 'Doctor', value: doctorQuery },
    { key: 'Status', value: statusQuery },
    { key: 'Priority', value: priorityQuery },
    { key: 'Date', value: dateQuery },
    { key: 'Time', value: timeQuery },
    { key: 'Type', value: typeQuery },
  ].filter((filter) => filter.value && filter.value.trim() !== '');

  const renderItem = (item: DataProps) => {
    const patient_name = `${item.patient.first_name} ${item.patient.last_name}`;
    return (
      <tr
        key={item.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <div className="space-y-0.5">
            <UserCell
              name={patient_name}
              meta={item.patient.gender.toLowerCase()}
              avatarUrl={item.patient.img}
              scrubTone="patient"
              size="sm"
            />
            {item.bookedByStaff && (
              <span className="block pl-10.5 text-[11px] text-status-warning-foreground">
                Booked by: {item.bookedByStaff.name} ({item.bookedByStaff.role})
              </span>
            )}
          </div>
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {formatDate(item.appointment_date, 'yyyy-MM-dd')}
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
          {item.time}
        </td>

        <td className="hidden py-3 pr-3 md:table-cell">
          <UserCell
            name={item.doctor.name}
            meta={item.doctor.specialization}
            avatarUrl={item.doctor.img}
            scrubTone="doctor"
            size="sm"
          />
        </td>

        <td className="hidden py-3 pr-3 xl:table-cell">
          <AppointmentStatusIndicator status={item.status} />
        </td>

        <td className="hidden py-3 pr-3 lg:table-cell">
          <AppointmentPriorityIndicator
            priorityLevel={item.priority_level}
            priorityScore={item.priority_score}
            priorityOverride={item.priority_override}
          />
        </td>

        <td className="py-3">
          <div className="flex items-center gap-2">
            <ViewAppointment id={item.id.toString()} />
            <AppointmentActionOptions
              userId={userId!}
              patientId={item.patient_id}
              doctorId={item.doctor_id}
              status={item.status}
              appointmentId={item.id}
            />
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointment Registry"
        subtitle="Manage scheduled consultations, triage priorities, and encounter statuses."
        badge={
          <StatusBadge variant="info" dot>
            {totalRecord} total
          </StatusBadge>
        }
        actions={isPatient ? <AppointmentContainer id={userId!} /> : undefined}
      />

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="info" dot>
            Normal: {priorityCounts['NORMAL'] || 0}
          </StatusBadge>
          <StatusBadge variant="warning" dot>
            Urgent: {priorityCounts['URGENT'] || 0}
          </StatusBadge>
          <StatusBadge variant="danger" dot>
            Emergency: {priorityCounts['EMERGENCY'] || 0}
          </StatusBadge>
          <StatusBadge variant="neutral" icon={<FileBarChart className="size-3.5" />}>
            Priority view enabled
          </StatusBadge>
        </div>
      )}

      <DataTableShell
        toolbar={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <AdvancedSearchInput />
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="neutral" icon={<Filter className="size-3" />}>
                  {activeFilters.length} active
                </StatusBadge>
                {activeFilters.map((filter, index) => (
                  <StatusBadge key={index} variant="info">
                    {filter.key}: {filter.value}
                  </StatusBadge>
                ))}
                <a
                  href="?"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all
                </a>
              </div>
            )}
          </div>
        }
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<Calendar className="size-6" />}
            title={
              hasActiveFilters
                ? 'No appointments match your search'
                : 'No appointments found'
            }
            description={
              hasActiveFilters
                ? 'Try adjusting your search criteria or clear filters to see all appointments.'
                : 'Appointments will appear here when they are scheduled.'
            }
            action={
              hasActiveFilters ? (
                <a
                  href="?"
                  className="inline-flex items-center rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Clear all filters
                </a>
              ) : undefined
            }
          />
        }
      >
        <div className="px-4 py-2 sm:px-5">
          {hasActiveFilters && (
            <p className="mb-3 text-xs text-muted-foreground">
              Found {totalRecord} appointment{totalRecord !== 1 ? 's' : ''} matching your criteria
            </p>
          )}
          <Table columns={columns} renderRow={renderItem} data={data} />
          <Pagination
            totalRecords={totalRecord}
            currentPage={currentPage}
            totalPages={totalPages}
            limit={DATA_LIMIT}
          />
        </div>
      </DataTableShell>
    </div>
  );
};

export default Appointments;
