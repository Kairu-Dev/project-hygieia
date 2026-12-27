/* eslint-disable */
import ClientPaymentButton from '@/components/billing-actions';
import { ProfileImage } from '@/components/profile-image';
import { getRole } from '@/utils/roles';
import { getPaymentByAppointmentId, getPaymentById } from '@/utils/services/payment-fetch';
import { auth } from '@clerk/nextjs/server';
import { Patient, Payment, PaymentMethod, PaymentStatus } from '@prisma/client';
import { format } from 'date-fns';
import { ArrowLeft, CreditCard, DollarSign, PercentIcon, Receipt, User } from 'lucide-react';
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

const getStatusColor = (status: PaymentStatus) => {
  switch (status) {
    case "PAID":
      return "text-status-success-foreground bg-status-success-subtle border-status-success/30";
    case "UNPAID":
      return "text-status-danger-foreground bg-status-danger-subtle border-status-danger/30";
    case "PART":
      return "text-status-warning-foreground bg-status-warning-subtle border-status-warning/30";
    default:
      return "text-muted-foreground bg-muted border-border";
  }
};

const getPaymentMethodIcon = (method: PaymentMethod) => {
  switch (method) {
    case "CASH":
      return <DollarSign className="h-5 w-5" />;
    case "CARD":
      return <CreditCard className="h-5 w-5" />;
    default:
      return <Receipt className="h-5 w-5" />;
  }
};

export default async function PaymentDetailsPage({ params, searchParams }: PaymentDetailsProps) {
  const resolvedParams = await Promise.resolve(params);
  const id = resolvedParams?.id;
  const resolvedSearchParams = await Promise.resolve(searchParams);
  const category = resolvedSearchParams?.cat || 'billing';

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

      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-4">
            <h1 className="text-base font-semibold text-foreground">Payment Details</h1>

            <div className="rounded-md border border-border bg-surface-subtle p-4 space-y-4">
              <div className="flex items-center gap-3">
                <ProfileImage
                  url={patient.img || ""}
                  name={fullName}
                  bgColor={patient.colorCode || undefined}
                />
                <div className="min-w-0">
                  <h2 className="truncate font-semibold text-foreground">{fullName}</h2>
                  <span className="text-xs capitalize text-muted-foreground">
                    {patient.gender?.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-clinical truncate">ID: {patient.id}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-clinical">{patient.phone}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 md:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-clinical text-base font-semibold text-foreground">
                Receipt #{payment.receipt_number}
              </h2>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusColor(paymentStatus)}`}>
                {paymentStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-md border border-border bg-surface-subtle p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Bill Date</p>
                <p className="font-clinical text-sm font-medium text-foreground">
                  {format(payment.bill_date, "MMMM dd, yyyy")}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Payment Date</p>
                <p className="font-clinical text-sm font-medium text-foreground">
                  {payment.payment_date
                    ? format(payment.payment_date, "MMMM dd, yyyy")
                    : "Unpaid"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Appointment ID</p>
                <p className="font-clinical text-sm font-medium text-foreground">
                  #{payment.appointment_id}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Payment Method</p>
                <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  {getPaymentMethodIcon(payment.payment_method)}
                  <span>{payment.payment_method}</span>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-border bg-surface-subtle p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">Billing Summary</h3>
              <div className="space-y-2.5 text-sm">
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
                {paymentStatus !== "PAID" && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-medium text-status-danger-foreground">Balance Due</span>
                    <span className="font-clinical font-semibold text-status-danger-foreground">
                      ₱{balance.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {paymentStatus !== "PAID" && <ClientPaymentButton payment={payment} />}
          </div>
        </div>

        {payment.bills && payment.bills.length > 0 && (
          <div className="mt-6 rounded-md border border-border bg-surface-subtle p-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Bill Items</h3>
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
                        {bill.service?.service_name || "Unknown Service"}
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
          </div>
        )}
      </div>
    </div>
  );
}