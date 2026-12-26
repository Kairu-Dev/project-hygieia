import { Table } from '@/components/tables/table';
import { Badge } from '@/components/ui/badge';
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
      className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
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
        <Badge variant="success">Active</Badge>
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
        {item?.lastSignInAt ? format(item.lastSignInAt, 'yyyy-MM-dd HH:mm') : '—'}
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
          <BriefcaseBusiness className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="font-clinical text-lg font-semibold text-foreground">{totalCount}</span>
          <span className="text-sm text-muted-foreground">Total Users</span>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 border-b border-border pb-3">
          <h1 className="text-base font-semibold text-foreground sm:text-lg">
            User Management
          </h1>
        </div>

        <Table columns={columns} data={data} renderRow={renderRow} />
      </div>
    </div>
  );
};

export default UserPage;