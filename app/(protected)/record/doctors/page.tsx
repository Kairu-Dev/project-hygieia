import { ActionDialog } from '@/components/action-dialog-admin';
import { ViewAction } from '@/components/action-options';
import { DoctorForm } from '@/components/forms/doctor-form';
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
import { checkRole } from '@/utils/roles';
import { getAllDoctors } from '@/utils/services/doctor';
import { DATA_LIMIT } from '@/utils/setting';
import { Doctor } from '@prisma/client';
import { format } from 'date-fns';
import { Users } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'Info', key: 'name' },
  { header: 'License #', key: 'license', className: 'hidden md:table-cell' },
  { header: 'Phone', key: 'contact', className: 'hidden md:table-cell' },
  { header: 'Email', key: 'email', className: 'hidden lg:table-cell' },
  { header: 'Joined Date', key: 'created_at', className: 'hidden xl:table-cell' },
  { header: 'Actions', key: 'action' },
];

const DoctorsList = async (props: SearchParamsProps) => {
  /* eslint-disable */
  const searchParams = await props.searchParams;
  const page = searchParams?.p || ('1' as string);
  const searchQuery = searchParams?.q || ('' as string);

  const { data, totalPages, totalRecords, currentPage } = await getAllDoctors({
    page,
    search: searchQuery,
  });

  if (!data) return null;

  const isAdmin = await checkRole('ADMIN');

  const renderRow = (item: Doctor) => (
    <tr
      key={item?.id}
      className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
    >
      <td className="py-3 pr-3">
        <div className="space-y-1">
          <UserCell
            name={item?.name}
            meta={item?.specialization}
            avatarUrl={item?.img}
            scrubTone="doctor"
            size="sm"
          />
          <div className="space-y-0.5 pl-10.5 text-xs text-muted-foreground md:hidden">
            <div className="font-clinical">License: {item?.license_number}</div>
            <div className="font-clinical">Phone: {item?.phone}</div>
          </div>
        </div>
      </td>

      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
        {item?.license_number}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
        {item?.phone}
      </td>
      <td className="hidden break-all py-3 pr-3 text-muted-foreground lg:table-cell">
        {item?.email}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
        {format(item?.created_at, 'yyyy-MM-dd')}
      </td>

      <td className="py-3">
        <div className="flex items-center justify-end gap-2">
          <ViewAction href={`doctors/${item?.id}`} />
          {isAdmin && <ActionDialog type="delete" id={item?.id} deleteType="doctor" />}
        </div>
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doctor Registry"
        subtitle="Active physicians, credentials, specializations, and schedules."
        badge={
          <StatusBadge variant="scrub-doctor" dot>
            {totalRecords} doctors
          </StatusBadge>
        }
        actions={isAdmin ? <DoctorForm /> : undefined}
      />

      <DataTableShell
        toolbar={<SearchInput />}
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<Users className="size-6" />}
            title="No doctors found"
            description={
              searchQuery
                ? 'Try adjusting your search query.'
                : 'Onboard physicians to populate the provider directory.'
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

export default DoctorsList;
