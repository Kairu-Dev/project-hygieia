import { ActionDialog } from '@/components/action-dialog-admin';
import { ActionOptions, ViewAction } from '@/components/action-options';
import NurseAppointmentWrapper from '@/components/nurse-appointment-wrapper';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import SearchInput from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { Button } from '@/components/ui/button';
import { SearchParamsProps } from '@/types';
import { calculateAge } from '@/utils';
import { checkRole } from '@/utils/roles';
import { getAllPatients } from '@/utils/services/patientFetchInfo';
import { DATA_LIMIT } from '@/utils/setting';
import { Patient } from '@prisma/client';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { format } from 'date-fns';
import { UserPen, Users } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'Patient Name', key: 'name' },
  { header: 'Gender', key: 'gender', className: 'hidden md:table-cell' },
  { header: 'Phone', key: 'contact', className: 'hidden md:table-cell' },
  { header: 'Email', key: 'email', className: 'hidden lg:table-cell' },
  { header: 'Address', key: 'address', className: 'hidden xl:table-cell' },
  { header: 'Last Visit', key: 'created_at', className: 'hidden xl:table-cell' },
  { header: 'Actions', key: 'action' },
];

interface PatientProps extends Patient {
  appointments: {
    medical: {
      created_at: Date;
      treatment_plan: string;
    }[];
  }[];
}

const PatientList = async (props: SearchParamsProps) => {
  const searchParams = await props.searchParams;
  const page = searchParams?.p || '1';
  const searchQuery = searchParams?.q || '';
  /* eslint-disable */

  const { data, totalPages, totalRecords, currentPage } = await getAllPatients({
    page,
    search: searchQuery,
  });

  const isAdmin = await checkRole('ADMIN');
  const isNurse = await checkRole('NURSE');

  if (!data) return null;

  const renderRow = (item: PatientProps) => {
    const lastVisit = item?.appointments[0]?.medical[0] || null;
    const name = `${item?.first_name} ${item?.last_name}`;

    return (
      <tr
        key={item?.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <div className="flex items-center gap-3">
            <ProfileImage url={item?.img!} name={name} bgColor={item?.colorCode!} />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">{name}</h3>
              <span className="text-xs text-muted-foreground">
                {calculateAge(item?.date_of_birth)}
              </span>
            </div>
          </div>
        </td>

        <td className="hidden py-3 pr-3 capitalize text-muted-foreground md:table-cell">
          {item?.gender?.toLowerCase()}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
          {item?.phone}
        </td>
        <td className="hidden py-3 pr-3 text-muted-foreground lg:table-cell">{item?.email}</td>
        <td className="hidden max-w-[200px] truncate py-3 pr-3 text-muted-foreground xl:table-cell">
          {item?.address}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
          {lastVisit ? (
            format(lastVisit?.created_at, 'yyyy-MM-dd HH:mm')
          ) : (
            <span className="font-sans italic text-muted-foreground/70">No visit yet</span>
          )}
        </td>

        <td className="py-3">
          <div className="flex items-center gap-2">
            <ViewAction href={`/patient/${item?.id}`} />
            <ActionOptions>
              <div className="space-y-2">
                <VisuallyHidden>
                  <Button className="text-sm font-medium">
                    <UserPen size={16} />
                    Edit
                  </Button>
                </VisuallyHidden>

                {isNurse && <NurseAppointmentWrapper patient={item} />}

                {isAdmin && (
                  <ActionDialog type="delete" id={item.id} deleteType="patient" />
                )}
              </div>
            </ActionOptions>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
          <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="font-clinical text-lg font-semibold text-foreground">
            {totalRecords}
          </span>
          <span className="text-sm text-muted-foreground">Total Patients</span>
        </div>

        <SearchInput />
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 border-b border-border pb-3">
          <h1 className="text-base font-semibold text-foreground sm:text-lg">
            Patient Registry
          </h1>
        </div>

        <Table columns={columns} data={data} renderRow={renderRow} />

        {totalPages && (
          <Pagination
            totalPages={totalPages}
            currentPage={currentPage}
            totalRecords={totalRecords}
            limit={DATA_LIMIT}
          />
        )}
      </div>
    </div>
  );
};

export default PatientList;

  
