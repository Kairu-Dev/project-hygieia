/* eslint-disable */
import { ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import {
  DataTableShell,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '@/components/primitives';
import SearchInput from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { Button } from '@/components/ui/button';
import { SearchParamsProps } from '@/types';
import { getPatientPaymentRecords } from '@/utils/services/payments';
import { DATA_LIMIT } from '@/utils/setting';
import { Patient, Payment } from '@prisma/client';
import { format } from 'date-fns';
import { ReceiptText } from 'lucide-react';
import { currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import React from 'react';

const columns = [
  { header: 'RNO', key: 'id' },
  { header: 'Bill Date', key: 'bill_date', className: 'hidden md:table-cell' },
  { header: 'Total', key: 'total', className: 'hidden lg:table-cell' },
  { header: 'Discount', key: 'discount', className: 'hidden lg:table-cell' },
  { header: 'Payable', key: 'payable', className: 'hidden lg:table-cell' },
  { header: 'Paid', key: 'amount_paid', className: 'hidden xl:table-cell' },
  { header: 'Status', key: 'status', className: 'hidden lg:table-cell' },
  { header: 'Actions', key: 'action' },
];

interface ExtendedProps extends Payment {
  patient: Patient;
}

const PatientBillingPage = async (props: SearchParamsProps) => {
  const user = await currentUser();
  if (!user) {
    redirect('/sign-in');
  }

  const searchParams = await props.searchParams;
  const page = searchParams?.p || '1';
  const searchQuery = searchParams?.q || '';

  const { data, totalPages, totalRecords, currentPage } = await getPatientPaymentRecords({
    page,
    search: searchQuery,
    patientId: user.id,
  });

  if (!data) return null;

  const renderRow = (item: ExtendedProps) => {
    const patient = item?.patient;
    const statusVariant =
      item?.status === 'PAID' ? 'success' : item?.status === 'UNPAID' ? 'danger' : 'warning';
    const balanceDue = item.total_amount - item.discount - item.amount_paid;
    const canPayNow = item.status !== 'PAID' && balanceDue > 0;

    return (
      <tr
        key={`${item?.id || 'unknown'}-${patient?.id || 'unknown'}`}
        className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
      >
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          #{item?.id}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {format(item?.bill_date, 'yyyy-MM-dd')}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground lg:table-cell">
          ₱{item?.total_amount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground lg:table-cell">
          ₱{item?.discount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs font-medium text-foreground lg:table-cell">
          ₱{(item?.total_amount - item?.discount).toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground xl:table-cell">
          ₱{item?.amount_paid.toFixed(2)}
        </td>
        <td className="hidden py-3 pr-3 lg:table-cell">
          <StatusBadge variant={statusVariant} dot>
            {item?.status}
          </StatusBadge>
        </td>
        <td className="py-3">
          <div className="flex flex-wrap items-center gap-2">
            {canPayNow && (
              <Button asChild size="sm">
                <Link href={`/record/payments/${item.id}`}>Pay Now</Link>
              </Button>
            )}
            <ViewAction href={`/record/appointments/${item?.appointment_id}?category=billing`} />
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Billing History"
        subtitle="Review your statements, payment receipts, and open balances in PHP."
        badge={
          <StatusBadge variant="scrub-patient" dot>
            {totalRecords} records
          </StatusBadge>
        }
      />

      <DataTableShell
        toolbar={<SearchInput />}
        isEmpty={data.length === 0}
        emptyState={
          <EmptyState
            icon={<ReceiptText className="size-6" />}
            title="No billing records yet"
            description="Your invoices and receipts will appear here after your visits."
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

export default PatientBillingPage;
