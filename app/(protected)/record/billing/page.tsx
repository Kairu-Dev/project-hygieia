import { ActionDialog } from '@/components/action-dialog-admin';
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
import { checkRole } from '@/utils/roles';
import { getPaymentRecords } from '@/utils/services/payments';
import { DATA_LIMIT } from '@/utils/setting';
import { Patient, Payment } from '@prisma/client';
import { format } from 'date-fns';
import { ReceiptText } from 'lucide-react';
import React from 'react';

const columns = [
  { header: 'RNO', key: 'id' },
  { header: 'Patient', key: 'info' },
  { header: 'Contact', key: 'phone', className: 'hidden md:table-cell' },
  { header: 'Bill Date', key: 'bill_date', className: 'hidden md:table-cell' },
  { header: 'Total', key: 'total', className: 'hidden xl:table-cell' },
  { header: 'Discount', key: 'discount', className: 'hidden xl:table-cell' },
  { header: 'Payable', key: 'payable', className: 'hidden xl:table-cell' },
  { header: 'Paid', key: 'amount_paid', className: 'hidden xl:table-cell' },
  { header: 'Status', key: 'status', className: 'hidden xl:table-cell' },
  { header: 'Actions', key: 'action' },
];

interface ExtendedProps extends Payment {
  patient: Patient;
}

const BillingPage = async (props: SearchParamsProps) => {
  const searchParams = await props.searchParams;
  const page = searchParams?.p || '1';
  const searchQuery = searchParams?.q || '';

  const { data, totalPages, totalRecords, currentPage } = await getPaymentRecords({
    page,
    search: searchQuery,
  });

  const isAdmin = await checkRole('ADMIN');

  if (!data) return null;

  const renderRow = (item: ExtendedProps) => {
    /* eslint-disable */
    const name = `${item?.patient?.first_name} ${item?.patient?.last_name}`;
    const patient = item?.patient;
    const statusVariant =
      item?.status === 'PAID' ? 'success' : item?.status === 'UNPAID' ? 'danger' : 'warning';

    return (
      <tr
        key={`${item?.id || 'unknown'}-${patient?.id || 'unknown'}`}
        className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
      >
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          #{item?.id}
        </td>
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
          {patient?.phone}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {format(item?.bill_date, 'yyyy-MM-dd')}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground xl:table-cell">
          ₱{item?.total_amount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
          ₱{item?.discount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs font-medium text-foreground xl:table-cell">
          ₱{(item?.total_amount - item?.discount).toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground xl:table-cell">
          ₱{item?.amount_paid.toFixed(2)}
        </td>
        <td className="hidden py-3 pr-3 xl:table-cell">
          <StatusBadge variant={statusVariant} dot>
            {item?.status}
          </StatusBadge>
        </td>
        <td className="py-3">
          <div className="flex items-center gap-2">
            <ViewAction href={`/record/payments/${item?.appointment_id}?category=billing`} />
            {isAdmin && (
              <ActionDialog type="delete" deleteType="payment" id={item?.id.toString()} />
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing Records Log"
        subtitle="Cashier and admin ledger for clinic invoices, discounts, and PHP settlements."
        badge={
          <StatusBadge variant="scrub-cashier" dot>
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
            title="No billing records found"
            description={
              searchQuery
                ? 'Try adjusting your search query.'
                : 'Invoices will appear here as encounters are billed.'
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

export default BillingPage;
