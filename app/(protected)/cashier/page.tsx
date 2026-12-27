import Link from "next/link";
import { ArrowRight, CheckCircle, Receipt, Wallet } from "@phosphor-icons/react/dist/ssr";
import db from "@/lib/db";
import {
  BentoPanel,
  EmptyState,
  KpiStrip,
  PageHeader,
  StatusBadge,
} from "@/components/primitives";

export const dynamic = "force-dynamic";

export default async function CashierPage() {
  const [unpaidCount, partialCount, paidCount] = await Promise.all([
    db.payment.count({ where: { status: "UNPAID" } }),
    db.payment.count({ where: { status: "PART" } }),
    db.payment.count({ where: { status: "PAID" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cashier Desk"
        subtitle="Electronic Statement of Account (e-SOA) oversight, statutory discounts, and payment collection."
        badge={
          <StatusBadge variant="scrub-cashier" dot>
            Cashier
          </StatusBadge>
        }
        actions={
          <Link
            href="/record/billing"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>Open Billing Overview</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <KpiStrip
        columns={3}
        items={[
          {
            label: "Unpaid Invoices",
            value: unpaidCount,
            meta: "Pending settlement",
            icon: <Receipt className="h-4 w-4" />,
            badge:
              unpaidCount > 0 ? (
                <StatusBadge variant="warning" dot>
                  Action Needed
                </StatusBadge>
              ) : undefined,
          },
          {
            label: "Partial Balances",
            value: partialCount,
            meta: "Split or installment payments",
            icon: <Wallet className="h-4 w-4" />,
          },
          {
            label: "Settled Invoices",
            value: paidCount,
            meta: "Completed statements",
            icon: <CheckCircle className="h-4 w-4" />,
          },
        ]}
      />

      <BentoPanel
        title="Settlement Queue"
        subtitle="Review open invoices, discounts, and payment statuses from Billing Overview"
        icon={<Receipt className="h-4 w-4" weight="duotone" />}
      >
        <EmptyState
          icon={<Receipt className="h-6 w-6" weight="duotone" />}
          title="Process payments from Billing Overview"
          description="Use the billing registry to inspect invoices, discounts, and payment statuses while the dedicated cashier terminal is being rolled out."
          action={
            <Link
              href="/record/billing"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <span>Go to Billing Overview</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      </BentoPanel>
    </div>
  );
}
