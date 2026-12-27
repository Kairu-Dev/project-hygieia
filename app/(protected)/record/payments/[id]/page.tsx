/* eslint-disable */
import ClientPaymentButton from '@/components/billing-actions';
import {
  BentoPanel,
  KeyValueGrid,
  PageHeader,
  StatusBadge,
  type StatusBadgeVariant,
  UserCell,
} from '@/components/primitives';
import { getRole } from '@/utils/roles';
import { getPaymentByAppointmentId, getPaymentById } from '@/utils/services/payment-fetch';
import { auth } from '@clerk/nextjs/server';
import { Patient, Payment, PaymentMethod, PaymentStatus } from '@prisma/client';
import { format } from 'date-fns';
import { ArrowLeft, CreditCard, DollarSign, PercentIcon, Receipt } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import React from 'react';

interface PaymentDetailsProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    cat?: string;
  }>;
}

interface BillItem {
  id: number;
  bill_id: number;
  service_id: number;
  service_date: Date;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  service: {
    id: number;
    service_name: string;
    description: string;
    price: number;
    created_at: Date;
    updated_at: Date;
  };
}

interface ExtendedPayment extends Payment {
  bills: BillItem[];
  patient: Patient;
}

const STATUS_BADGE_VARIANT: Record<PaymentStatus, StatusBadgeVariant> = {
  PAID: 'success',
  UNPAID: 'danger',
  PART: 'warning',
};

const getPaymentMethodIcon = (method: PaymentMethod) => {
  switch (method) {
    case 'CASH':
      return <DollarSign className="h-4 w-4" />;
    case 'CARD':
      return <CreditCard className="h-4 w-4" />;
    default:
      return <Receipt className="h-4 w-4" />;
  }
};

export default async function PaymentDetailsPage({ params }: PaymentDetailsProps) {
  const resolvedParams = await Promise.resolve(params);
  const id = resolvedParams?.id;

  if (!id || !/^\d+$/.test(id) || Number(id) <= 0) {
    notFound();
  }

  const [{ userId }, role] = await Promise.all([auth(), getRole()]);
  if (!userId) {
    redirect('/sign-in');
  }

  let response = await getPaymentById(id);

  if (!response.success || !response.data) {
    response = await getPaymentByAppointmentId(id);
  }

  if (!response.success || !response.data) {
    notFound();
  }

  const payment = response.data as ExtendedPayment;
  if (role === 'patient' && payment.patient_id !== userId) {
    redirect('/patient');
  }
  const payable = payment.total_amount - payment.discount;
  const balance = payable - payment.amount_paid;
  const patient = payment.patient;
  const fullName = `${patient.first_name} ${patient.last_name}`;
  const paymentStatus = payment.status;

  return (
    <div className="space-y-6">
      <Link
        href={`/record/appointments/${payment.appointment_id}?category=billing`}
        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Billing</span>
      </Link>

      <PageHeader
        title={`Receipt #${payment.receipt_number}`}
        subtitle={`Appointment #${payment.appointment_id} · Official clinic statement`}
        badge={
          <StatusBadge variant={STATUS_BADGE_VARIANT[paymentStatus] ?? 'neutral'} dot>
            {paymentStatus}
          </StatusBadge>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="space-y-4 md:col-span-4">
          <BentoPanel title="Patient">
            <div className="space-y-4">
              <UserCell
                name={fullName}
                meta={patient.gender?.toLowerCase()}
                avatarUrl={patient.img}
                scrubTone="patient"
              />
              <KeyValueGrid
                columns={2}
                items={[
                  { label: 'Patient ID', value: patient.id, mono: true, fullWidth: true },
                  { label: 'Phone', value: patient.phone || '—', mono: true, fullWidth: true },
                ]}
              />
            </div>
          </BentoPanel>
        </div>

        <div className="space-y-4 md:col-span-8">
          <BentoPanel title="Payment Summary">
            <div className="space-y-5">
              <KeyValueGrid
                columns={2}
                items={[
                  {
                    label: 'Bill Date',
                    value: format(payment.bill_date, 'MMMM dd, yyyy'),
                  },
                  {
                    label: 'Payment Date',
                    value: payment.payment_date
                      ? format(payment.payment_date, 'MMMM dd, yyyy')
                      : 'Unpaid',
                  },
                  {
                    label: 'Appointment ID',
                    value: `#${payment.appointment_id}`,
                  },
                  {
                    label: 'Payment Method',
                    value: (
                      <span className="inline-flex items-center gap-1.5">
                        {getPaymentMethodIcon(payment.payment_method)}
                        <span>{payment.payment_method}</span>
                      </span>
                    ),
                  },
                ]}
              />

              <div className="space-y-2.5 rounded-xl border border-border bg-surface-subtle/60 p-4 text-sm">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Total Amount</span>
                  <span className="font-clinical font-medium text-foreground">
                    ₱{payment.total_amount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">Discount</span>
                    {payment.discount > 0 && payment.total_amount > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-status-info-subtle px-2 py-0.5 font-clinical text-xs text-status-info-foreground">
                        <PercentIcon className="h-3 w-3" aria-hidden="true" />
                        {((payment.discount / payment.total_amount) * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <span className="font-clinical text-foreground">
                    ₱{payment.discount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Payable Amount</span>
                  <span className="font-clinical font-medium text-foreground">
                    ₱{payable.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Amount Paid</span>
                  <span className="font-clinical font-medium text-status-success-foreground">
                    ₱{payment.amount_paid.toFixed(2)}
                  </span>
                </div>
                {paymentStatus !== 'PAID' && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-medium text-status-danger-foreground">Balance Due</span>
                    <span className="font-clinical font-semibold text-status-danger-foreground">
                      ₱{balance.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {paymentStatus !== 'PAID' && <ClientPaymentButton payment={payment} />}
            </div>
          </BentoPanel>
        </div>
      </div>

      {payment.bills && payment.bills.length > 0 && (
        <BentoPanel title="Bill Items">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 font-medium">Item</th>
                  <th className="pb-2 font-medium">Quantity</th>
                  <th className="pb-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payment.bills.map((bill) => (
                  <tr key={bill.id} className="border-b border-border/70 last:border-b-0">
                    <td className="py-2.5 text-foreground">
                      {bill.service?.service_name || 'Unknown Service'}
                    </td>
                    <td className="py-2.5 font-clinical text-muted-foreground">{bill.quantity}</td>
                    <td className="py-2.5 text-right font-clinical font-medium text-foreground">
                      ₱{bill.total_cost.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoPanel>
      )}
    </div>
  );
}
