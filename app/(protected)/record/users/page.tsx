import {
  DataTableShell,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '@/components/primitives';
import { Table } from '@/components/tables/table';
import { clerkClient } from '@clerk/nextjs/server';
import { format } from 'date-fns';
import { BriefcaseBusiness } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'User ID', key: 'id', className: 'hidden lg:table-cell' },
  { header: 'Name', key: 'name' },
  { header: 'Email', key: 'email', className: 'hidden md:table-cell' },
  { header: 'Role', key: 'role' },
  { header: 'Status', key: 'status' },
  { header: 'Last Login', key: 'last_login', className: 'hidden xl:table-cell' },
];

interface UserProps {
  id: string;
  firstName: string;
  lastName: string;
  emailAddresses: { emailAddress: string }[];
  publicMetadata: { role: string };
  lastSignInAt: number | string;
}

const UserPage = async () => {
  const client = await clerkClient();
  const { data, totalCount } = await client.users.getUserList({
    orderBy: '-created_at',
  });

  const renderRow = (item: UserProps) => (
    <tr
      key={item.id}
      className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
    >
      <td className="hidden py-3 pr-3 font-clinical text-xs text-muted-foreground lg:table-cell">
        {item?.id}
      </td>
      <td className="py-3 pr-3 font-medium text-foreground">
        {item?.firstName} {item?.lastName}
      </td>
      <td className="hidden py-3 pr-3 text-muted-foreground md:table-cell">
        {item?.emailAddresses[0]?.emailAddress}
      </td>
      <td className="py-3 pr-3 capitalize text-foreground">
        {item?.publicMetadata?.role}
      </td>
      <td className="py-3 pr-3">
        <StatusBadge variant="success" dot>
          Active
        </StatusBadge>
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
        {item?.lastSignInAt ? format(item.lastSignInAt, 'yyyy-MM-dd HH:mm') : '—'}
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Clerk directory accounts, assigned roles, and recent sign-in activity."
        badge={
          <StatusBadge variant="scrub-admin" dot>
            {totalCount} users
          </StatusBadge>
        }
      />

      <DataTableShell
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<BriefcaseBusiness className="size-6" />}
            title="No users found"
            description="Authenticated accounts will appear here once provisioned."
          />
        }
      >
        <div className="px-4 py-2 sm:px-5">
          <Table columns={columns} data={data} renderRow={renderRow} />
        </div>
      </DataTableShell>
    </div>
  );
};

export default UserPage;
