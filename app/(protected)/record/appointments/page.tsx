/* eslint-disable */
import { AppointmentActionOptions } from '@/components/appointment-actions-options';
import AppointmentContainer from '@/components/appointment-container';
import AppointmentStatusIndicator from '@/components/appointment-status-indicator';
import AppointmentPriorityIndicator from '@/components/AppointmentPriorityIndicator';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import AdvancedSearchInput from '@/components/advanced-search-input';
import { Table } from '@/components/tables/table';
import { Badge } from '@/components/ui/badge';
import ViewAppointment from '@/components/view-appointments';
import { checkRole, getRole } from '@/utils/roles';
import { getPatientAppointments } from '@/utils/services/appointment';
import { DATA_LIMIT } from '@/utils/setting';
import { auth } from '@clerk/nextjs/server';
import { PriorityLevel } from '@prisma/client';
import { formatDate } from 'date-fns';
import { AlertCircle, AlertTriangle, Calendar, CircleCheck, FileBarChart, Filter, X } from 'lucide-react';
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
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <div className="flex items-center gap-2.5">
            <ProfileImage
              url={item.patient.img || undefined}
              name={patient_name}
              bgColor={item.patient.colorCode || undefined}
            />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">{patient_name}</h3>
              <div className="flex flex-col">
                <span className="text-xs capitalize text-muted-foreground">
                  {item.patient.gender.toLowerCase()}
                </span>
                {item.bookedByStaff && (
                  <span className="text-xs text-status-warning-foreground">
                    Booked by: {item.bookedByStaff.name} ({item.bookedByStaff.role})
                  </span>
                )}
              </div>
            </div>
          </div>
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {formatDate(item.appointment_date, 'yyyy-MM-dd')}
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
          {item.time}
        </td>

        <td className="hidden py-3 pr-3 md:table-cell">
          <div className="flex items-center gap-2.5">
            <ProfileImage
              url={item.doctor.img || undefined}
              name={item.doctor.name}
              bgColor={item.doctor.colorCode || undefined}
            />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">{item.doctor.name}</h3>
              <span className="text-xs capitalize text-muted-foreground">
                {item.doctor.specialization}
              </span>
            </div>
          </div>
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
      <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="font-clinical text-lg font-semibold text-foreground">{totalRecord}</span>
            <span className="text-xs text-muted-foreground sm:text-sm">Total</span>
          </div>

          {isAdmin && (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
                <CircleCheck className="h-4 w-4 text-status-info" aria-hidden="true" />
                <span className="font-clinical text-lg font-semibold text-foreground">
                  {priorityCounts['NORMAL'] || 0}
                </span>
                <span className="text-xs text-muted-foreground sm:text-sm">Normal</span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
                <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
                <span className="font-clinical text-lg font-semibold text-foreground">
                  {priorityCounts['URGENT'] || 0}
                </span>
                <span className="text-xs text-muted-foreground sm:text-sm">Urgent</span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
                <AlertCircle className="h-4 w-4 text-status-danger" aria-hidden="true" />
                <span className="font-clinical text-lg font-semibold text-foreground">
                  {priorityCounts['EMERGENCY'] || 0}
                </span>
                <span className="text-xs text-muted-foreground sm:text-sm">Emergency</span>
              </div>
            </>
          )}

          {hasActiveFilters && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2">
              <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="font-clinical text-lg font-semibold text-foreground">
                {activeFilters.length}
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">Active filters</span>
            </div>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:w-fit">
          <AdvancedSearchInput />
          {isPatient && <AppointmentContainer id={userId!} />}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <h1 className="text-base font-semibold text-foreground sm:text-lg">
            Appointment Registry
          </h1>
          {isAdmin && (
            <Badge variant="outline" className="gap-1.5 text-xs">
              <FileBarChart className="h-3.5 w-3.5" aria-hidden="true" />
              Priority view enabled
            </Badge>
          )}
        </div>

        {hasActiveFilters && (
          <div className="mb-4 rounded-md border border-border bg-surface-subtle p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Filter className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Active Filters ({activeFilters.length})
              </span>
              <a
                href="?"
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear all
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeFilters.map((filter, index) => (
                <Badge key={index} variant="secondary" className="gap-1 font-normal">
                  <span className="font-medium">{filter.key}:</span>
                  <span className="max-w-36 truncate">{filter.value}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <p className="mb-3 text-xs text-muted-foreground">
            {data.length > 0
              ? `Found ${totalRecord} appointment${totalRecord !== 1 ? 's' : ''} matching your criteria`
              : 'No appointments found matching your criteria'}
          </p>
        )}

        {data?.length > 0 ? (
          <Table columns={columns} renderRow={renderItem} data={data} />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border py-12 text-center">
            <Calendar className="mb-3 h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              {hasActiveFilters ? 'No appointments match your search' : 'No appointments found'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              {hasActiveFilters
                ? 'Try adjusting your search criteria or clear filters to see all appointments.'
                : 'Appointments will appear here when they are scheduled.'}
            </p>
            {hasActiveFilters && (
              <a
                href="?"
                className="mt-4 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                Clear all filters
              </a>
            )}
          </div>
        )}

        {data?.length > 0 && (
          <Pagination
            totalRecords={totalRecord}
            currentPage={currentPage}
            totalPages={totalPages}
            limit={DATA_LIMIT}
          />
        )}
      </div>
    </div>
  );
};

export default Appointments;