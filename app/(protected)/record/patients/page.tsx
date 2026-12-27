import { ActionDialog } from '@/components/action-dialog-admin';
import { ActionOptions, ViewAction } from '@/components/action-options';
import NurseAppointmentWrapper from '@/components/nurse-appointment-wrapper';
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
        className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <UserCell
            name={name}
            meta={calculateAge(item?.date_of_birth)}
            avatarUrl={item?.img}
            scrubTone="patient"
            size="sm"
          />
        </td>

        <td className="hidden py-3 pr-3 capitalize text-muted-foreground md:table-cell">
          {item?.gender?.toLowerCase()}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
          {item?.phone}
        </td>
        <td className="hidden py-3 pr-3 text-muted-foreground lg:table-cell">
          {item?.email}
        </td>
        <td className="hidden max-w-[200px] truncate py-3 pr-3 text-muted-foreground xl:table-cell">
          {item?.address}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
          {lastVisit ? (
            format(lastVisit?.created_at, 'yyyy-MM-dd HH:mm')
          ) : (
            <span className="font-sans italic text-muted-foreground/70">
              No visit yet
            </span>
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
      <PageHeader
        title="Patient Registry"
        subtitle="Directory of registered patients with quick access to ASCLEPIUS charts and assisted booking."
        badge={
          <StatusBadge variant="scrub-patient" dot>
            {totalRecords} patients
          </StatusBadge>
        }
      />

      <DataTableShell
        toolbar={<SearchInput />}
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<Users className="size-6" />}
            title="No patients found"
            description={
              searchQuery
                ? 'Try a different name, phone number, or email search.'
                : 'Registered patients will appear here once onboarded.'
            }
          />
        }
      >
        <div className="px-4 py-2 sm:px-5">
          <Table columns={columns} data={data} renderRow={renderRow} />
          {totalPages ? (
            <Pagination
              totalPages={totalPages}
              currentPage={currentPage}
              totalRecords={totalRecords}
              limit={DATA_LIMIT}
            />
          ) : null}
        </div>
      </DataTableShell>
    </div>
  );
};

export default PatientList;
