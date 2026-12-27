import { ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import {
  DataTableShell,
  EmptyState,
  PageHeader,
  StatusBadge,
  UserCell,
} from '@/components/primitives';
import SearchInput from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { SearchParamsProps } from '@/types';
import { getMedicalRecords } from '@/utils/services/medical-records';
import { DATA_LIMIT } from '@/utils/setting';
import { Diagnosis, LabTest, MedicalRecords, Patient } from '@prisma/client';
import { format } from 'date-fns';
import { BriefcaseMedical } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'Patient', key: 'name' },
  { header: 'Date & Time', key: 'medical_date', className: 'hidden md:table-cell' },
  { header: 'Doctor ID', key: 'doctor', className: 'hidden 2xl:table-cell' },
  { header: 'Diagnosis', key: 'diagnosis', className: 'hidden lg:table-cell' },
  { header: 'Action', key: 'action' },
];

interface ExtendedProps extends MedicalRecords {
  patient: Patient;
  diagnosis: Diagnosis[];
  lab_test: LabTest[];
}

const MedicalRecordsPage = async (props: SearchParamsProps) => {
  const searchParams = await props.searchParams;
  const page = searchParams?.p || '1';
  const searchQuery = searchParams?.q || '';
  /* eslint-disable */

  const { data, totalPages, totalRecords, currentPage } = await getMedicalRecords({
    page,
    search: searchQuery,
  });

  if (!data) return null;

  const renderRow = (item: ExtendedProps) => {
    const name = `${item?.patient?.first_name} ${item?.patient?.last_name}`;
    const patient = item?.patient;
    return (
      <tr
        key={item?.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <UserCell
            name={name}
            meta={patient?.gender?.toLowerCase()}
            avatarUrl={item?.patient?.img}
            scrubTone="patient"
            size="sm"
          />
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {format(item?.created_at, 'yyyy-MM-dd HH:mm')}
        </td>
        <td className="hidden py-3 pr-3 font-clinical text-xs text-muted-foreground 2xl:table-cell">
          {item?.doctor_id}
        </td>
        <td className="hidden py-3 pr-3 text-sm lg:table-cell">
          {item?.diagnosis?.length === 0 ? (
            <StatusBadge variant="neutral">None recorded</StatusBadge>
          ) : (
            <StatusBadge variant="info" dot>
              {item?.diagnosis.length} found
            </StatusBadge>
          )}
        </td>

        <td className="py-3">
          <ViewAction href={`/record/appointments/${item?.appointment_id}`} />
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Records Log"
        subtitle="Chronological encounter records, diagnoses, and linked clinical charts."
        badge={
          <StatusBadge variant="info" dot>
            {totalRecords} records
          </StatusBadge>
        }
      />

      <DataTableShell
        toolbar={<SearchInput />}
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<BriefcaseMedical className="size-6" />}
            title="No medical records found"
            description={
              searchQuery
                ? 'Try adjusting your search query.'
                : 'Clinical encounter records will appear here after consultations.'
            }
          />
        }
      >
        <div className="px-4 py-2 sm:px-5">
          <Table columns={columns} data={data} renderRow={renderRow} />
          <Pagination
            totalPages={totalPages}
            currentPage={currentPage}
            totalRecords={totalRecords}
            limit={DATA_LIMIT}
          />
        </div>
      </DataTableShell>
    </div>
  );
};

export default MedicalRecordsPage;
