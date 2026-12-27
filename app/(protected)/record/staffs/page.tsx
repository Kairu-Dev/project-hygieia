import { ActionDialog } from '@/components/action-dialog-admin';
import { StaffForm } from '@/components/forms/staff-form';
import { Pagination } from '@/components/pagination';
import {
  DataTableShell,
  EmptyState,
  PageHeader,
  StatusBadge,
  type StatusBadgeVariant,
  UserCell,
} from '@/components/primitives';
import SearchInput from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { SearchParamsProps } from '@/types';
import { checkRole } from '@/utils/roles';
import { getAllStaff } from '@/utils/services/staff';
import { DATA_LIMIT } from '@/utils/setting';
import { Staff } from '@prisma/client';
import { format } from 'date-fns';
import { Users } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'Info', key: 'name' },
  { header: 'Role', key: 'role', className: 'hidden md:table-cell' },
  { header: 'Phone', key: 'contact', className: 'hidden md:table-cell' },
  { header: 'Email', key: 'email', className: 'hidden lg:table-cell' },
  { header: 'Joined Date', key: 'created_at', className: 'hidden xl:table-cell' },
  { header: 'Actions', key: 'action' },
];

const STAFF_ROLE_VARIANT: Record<string, StatusBadgeVariant> = {
  ADMIN: 'scrub-admin',
  DOCTOR: 'scrub-doctor',
  NURSE: 'scrub-nurse',
  LAB_TECHNICIAN: 'scrub-medtech',
  CASHIER: 'scrub-cashier',
};

const StaffList = async (props: SearchParamsProps) => {
  const searchParams = await props.searchParams;
  const page = searchParams?.p || ('1' as string);
  const searchQuery = searchParams?.q || ('' as string);
  /* eslint-disable */

  const { data, totalPages, totalRecords, currentPage } = await getAllStaff({
    page,
    search: searchQuery,
  });

  if (!data) return null;

  const isAdmin = await checkRole('ADMIN');

  const renderRow = (item: Staff) => (
    <tr
      key={item?.id}
      className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
    >
      <td className="py-3 pr-3">
        <UserCell
          name={item?.name}
          meta={item?.phone}
          avatarUrl={item?.img}
          scrubTone={
            item?.role === 'NURSE'
              ? 'nurse'
              : item?.role === 'ADMIN'
                ? 'admin'
                : item?.role === 'CASHIER'
                  ? 'cashier'
                  : item?.role === 'LAB_TECHNICIAN'
                    ? 'medtech'
                    : 'none'
          }
          size="sm"
        />
      </td>

      <td className="hidden py-3 pr-3 md:table-cell">
        <StatusBadge
          variant={STAFF_ROLE_VARIANT[item?.role] ?? 'neutral'}
          dot
        >
          {item?.role?.toLowerCase().replace(/_/g, ' ')}
        </StatusBadge>
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
        {item?.phone}
      </td>
      <td className="hidden py-3 pr-3 text-muted-foreground lg:table-cell">
        {item?.email}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
        {format(item?.created_at, 'yyyy-MM-dd')}
      </td>

      <td className="py-3">
        <div className="flex items-center gap-2">
          <ActionDialog type="staff" id={item?.id} data={item} />
          {isAdmin && <ActionDialog type="delete" id={item?.id} deleteType="staff" />}
        </div>
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Registry"
        subtitle="Manage nurses, medtechs, cashiers, and administrative personnel."
        badge={
          <StatusBadge variant="scrub-nurse" dot>
            {totalRecords} staff
          </StatusBadge>
        }
        actions={isAdmin ? <StaffForm /> : undefined}
      />

      <DataTableShell
        toolbar={<SearchInput />}
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<Users className="size-6" />}
            title="No staff members found"
            description={
              searchQuery
                ? 'Try adjusting your search query.'
                : 'Add staff members to populate the roster.'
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

export default StaffList;
