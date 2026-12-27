import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft } from "lucide-react";
import { PrintableEsoa } from "@/components/cashier/printable-esoa";
import ClientPaymentButton from "@/components/billing-actions";
import { PageHeader, StatusBadge } from "@/components/primitives";
import { getRole } from "@/utils/roles";
import { getPaymentEsoaById } from "@/utils/services/cashier";
import { getPaymentByAppointmentId, getPaymentById } from "@/utils/services/payment-fetch";

interface PaymentDetailsProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ cat?: string }>;
}

export default async function PaymentDetailsPage({ params }: PaymentDetailsProps) {
  const { id } = await params;

  if (!id || !/^\d+$/.test(id) || Number(id) <= 0) {
    notFound();
  }

  const [{ userId }, role] = await Promise.all([auth(), getRole()]);
  if (!userId) {
    redirect("/sign-in");
  }

  let invoice = await getPaymentEsoaById(Number(id));

  if (!invoice) {
    const byAppt = await getPaymentByAppointmentId(id);
    if (byAppt.success && byAppt.data) {
      invoice = await getPaymentEsoaById(byAppt.data.id);
    }
  }

  if (!invoice) {
    notFound();
  }

  if (role === "patient" && invoice.patient_id !== userId) {
    redirect("/patient");
  }

  const rawPaymentRes = await getPaymentById(String(invoice.id));
  const legacyPayment = rawPaymentRes.success ? rawPaymentRes.data : null;

  const backHref =
    role === "cashier" || role === "admin" ? "/cashier" : "/record/billing/patient";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{role === "cashier" || role === "admin" ? "Back to Cashier Desk" : "Back to Billing"}</span>
        </Link>
      </div>

      <div className="print:hidden">
        <PageHeader
          title={`e-SOA ${invoice.soa_number ?? `#${invoice.receipt_number}`}`}
          subtitle={`Appointment #${invoice.appointment_id} · Official Philippine clinic statement`}
          badge={
            <StatusBadge
              variant={
                invoice.status === "PAID"
                  ? "success"
                  : invoice.status === "PART"
                    ? "warning"
                    : "danger"
              }
              dot
            >
              {invoice.status}
            </StatusBadge>
          }
        />
      </div>

      <PrintableEsoa invoice={invoice} />

      {invoice.status !== "PAID" && legacyPayment && (
        <div className="print:hidden">
          <ClientPaymentButton payment={legacyPayment} />
        </div>
      )}
    </div>
  );
}
