import { ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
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
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <div className="flex items-center gap-3">
            <ProfileImage
              url={item?.patient?.img!}
              name={name}
              bgColor={patient?.colorCode!}
            />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">{name}</h3>
              <span className="text-xs capitalize text-muted-foreground">
                {patient?.gender?.toLowerCase()}
              </span>
            </div>
          </div>
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {format(item?.created_at, 'yyyy-MM-dd HH:mm')}
        </td>
        <td className="hidden py-3 pr-3 font-clinical text-xs text-muted-foreground 2xl:table-cell">
          {item?.doctor_id}
        </td>
        <td className="hidden py-3 pr-3 text-sm lg:table-cell">
          {item?.diagnosis?.length === 0 ? (
            <span className="italic text-muted-foreground">No diagnosis found</span>
          ) : (
            <span className="font-clinical text-foreground">
              {item?.diagnosis.length} found
            </span>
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
          <BriefcaseMedical className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="font-clinical text-lg font-semibold text-foreground">
            {totalRecords}
          </span>
          <span className="text-sm text-muted-foreground">Total Records</span>
        </div>

        <SearchInput />
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 border-b border-border pb-3">
          <h1 className="text-base font-semibold text-foreground sm:text-lg">
            Medical Records Log
          </h1>
        </div>

        <Table columns={columns} data={data} renderRow={renderRow} />

        <Pagination
          totalPages={totalPages}
          currentPage={currentPage}
          totalRecords={totalRecords}
          limit={DATA_LIMIT}
        />
      </div>
    </div>
  );
};

export default MedicalRecordsPage;
