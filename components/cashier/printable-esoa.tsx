"use client";

import { Printer } from "@phosphor-icons/react";
import { formatPhpCurrency } from "@/lib/esoa";
import type { CashierInvoiceItem } from "@/utils/services/cashier";
import { Button } from "@/components/ui/button";

export interface PrintableEsoaProps {
  invoice: CashierInvoiceItem;
  showPrintButton?: boolean;
}

export function PrintableEsoa({ invoice, showPrintButton = true }: PrintableEsoaProps) {
  const { breakdown } = invoice;
  const soaLabel = invoice.soa_number ?? `SOA-PENDING-${invoice.id}`;

  return (
    <div className="space-y-4">
      {showPrintButton && (
        <div className="flex justify-end print:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print e-SOA</span>
          </Button>
        </div>
      )}

      <article className="rounded-xl border border-border bg-white p-6 text-slate-900 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Hygieia Clinic Management
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Electronic Statement of Account (e-SOA)
            </h2>
            <p className="text-xs text-slate-500">
              BIR EOPT-Aligned Summary · Philippine Statutory Discount Breakdown
            </p>
          </div>
          <div className="text-right font-mono text-xs tabular-nums text-slate-700">
            <p className="font-semibold text-slate-900">{soaLabel}</p>
            <p>Receipt #{invoice.receipt_number}</p>
            <p>Bill Date: {new Date(invoice.bill_date).toLocaleDateString("en-PH")}</p>
          </div>
        </header>

        <section className="grid gap-4 border-b border-slate-200 py-4 text-xs sm:grid-cols-2">
          <div>
            <p className="uppercase tracking-wide text-slate-500">Patient</p>
            <p className="text-sm font-medium text-slate-900">{invoice.patient_name}</p>
            <p className="text-slate-600">{invoice.patient_address || "—"}</p>
          </div>
          <div className="sm:text-right">
            <p className="uppercase tracking-wide text-slate-500">Coverage & Statutory ID</p>
            <p className="text-sm font-medium text-slate-900">
              {invoice.discount_type.replaceAll("_", " ")}
            </p>
            {invoice.osca_pwd_id && (
              <p className="font-mono text-slate-600">OSCA/PWD ID: {invoice.osca_pwd_id}</p>
            )}
            {invoice.hmo_provider && (
              <p className="text-slate-600">
                HMO: {invoice.hmo_provider}
                {invoice.hmo_loa_number ? ` (LOA: ${invoice.hmo_loa_number})` : ""}
              </p>
            )}
          </div>
        </section>

        <section className="border-b border-slate-200 py-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-500">
                <th className="pb-2 font-medium">Service</th>
                <th className="pb-2 text-right font-medium">Qty</th>
                <th className="pb-2 text-right font-medium">Unit Cost</th>
                <th className="pb-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.bills.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-3 text-slate-500">
                    Consultation / Encounter Charges
                  </td>
                </tr>
              ) : (
                invoice.bills.map((bill) => (
                  <tr key={bill.id} className="border-b border-slate-100 last:border-b-0">
                    <td className="py-2 text-slate-900">{bill.service_name}</td>
                    <td className="py-2 text-right font-mono tabular-nums">{bill.quantity}</td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {formatPhpCurrency(bill.unit_cost)}
                    </td>
                    <td className="py-2 text-right font-mono font-medium tabular-nums">
                      {formatPhpCurrency(bill.total_cost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="space-y-1.5 border-b border-slate-200 py-4 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">Gross Charges</span>
            <span className="font-mono tabular-nums">{formatPhpCurrency(breakdown.grossAmount)}</span>
          </div>
          {breakdown.vatExemptAmount > 0 && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-600">Less: 12% VAT Exempt</span>
                <span className="font-mono tabular-nums">
                  -{formatPhpCurrency(breakdown.vatExemptAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">VAT-Exempt Base (Gross ÷ 1.12)</span>
                <span className="font-mono tabular-nums">
                  {formatPhpCurrency(breakdown.vatExemptBase)}
                </span>
              </div>
            </>
          )}
          {breakdown.statutoryDiscount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">
                Less:{" "}
                {invoice.discount_type === "SENIOR_CITIZEN" || invoice.discount_type === "PWD"
                  ? "20% Statutory Discount (RA 9994/10754)"
                  : "Clinic Discount"}
              </span>
              <span className="font-mono tabular-nums">
                -{formatPhpCurrency(breakdown.statutoryDiscount)}
              </span>
            </div>
          )}
          {breakdown.philhealthAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Less: PhilHealth Deduction</span>
              <span className="font-mono tabular-nums">
                -{formatPhpCurrency(breakdown.philhealthAmount)}
              </span>
            </div>
          )}
          {breakdown.hmoCoveredAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Less: HMO LOA Coverage</span>
              <span className="font-mono tabular-nums">
                -{formatPhpCurrency(breakdown.hmoCoveredAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
            <span>Net Out-of-Pocket Payable</span>
            <span className="font-mono tabular-nums">{formatPhpCurrency(breakdown.netPayable)}</span>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span>Total Paid (Tenders)</span>
            <span className="font-mono tabular-nums">{formatPhpCurrency(breakdown.amountPaid)}</span>
          </div>
          <div className="flex justify-between font-semibold text-slate-900">
            <span>Balance Due</span>
            <span className="font-mono tabular-nums">{formatPhpCurrency(breakdown.balanceDue)}</span>
          </div>
        </section>

        {invoice.tenders.length > 0 && (
          <section className="pt-4 text-xs">
            <p className="mb-2 uppercase tracking-wide text-slate-500">Payment Tender Ledger</p>
            <div className="space-y-1">
              {invoice.tenders.map((t) => (
                <div key={t.id} className="flex items-center justify-between font-mono tabular-nums">
                  <span>
                    {t.method}
                    {t.reference_no ? ` · Ref: ${t.reference_no}` : ""}
                  </span>
                  <span>{formatPhpCurrency(t.amount)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
