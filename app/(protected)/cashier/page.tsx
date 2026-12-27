import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Receipt,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { getCashierDeskData } from "@/utils/services/cashier";
import { KpiStrip, PageHeader, StatusBadge } from "@/components/primitives";
import { CashierDesk } from "@/components/cashier/cashier-desk";

export const dynamic = "force-dynamic";

export default async function CashierPage() {
  const { invoices, services, counts } = await getCashierDeskData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cashier Desk"
        subtitle="Philippine e-SOA statutory discounts (RA 9994/10754), PhilHealth/HMO deductions, and split-tender settlement."
        badge={
          <StatusBadge variant="scrub-cashier" dot>
            Cashier
          </StatusBadge>
        }
        actions={
          <Link
            href="/record/billing"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <span>Billing Log</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <KpiStrip
        columns={3}
        items={[
          {
            label: "Unpaid Invoices",
            value: counts.unpaid,
            meta: "Pending settlement",
            icon: <Receipt className="h-4 w-4" />,
            badge:
              counts.unpaid > 0 ? (
                <StatusBadge variant="warning" dot>
                  Action Needed
                </StatusBadge>
              ) : undefined,
          },
          {
            label: "Partial Balances",
            value: counts.partial,
            meta: "Split or installment payments",
            icon: <Wallet className="h-4 w-4" />,
          },
          {
            label: "Settled Invoices",
            value: counts.paid,
            meta: "Completed statements",
            icon: <CheckCircle className="h-4 w-4" />,
          },
        ]}
      />

      <CashierDesk initialInvoices={invoices} services={services} />
    </div>
  );
}
