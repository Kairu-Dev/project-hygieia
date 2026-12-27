"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Receipt, Wallet, Printer, Plus, Trash } from "@phosphor-icons/react";
import {
  addBillServiceItem,
  applyEsoaAdjustments,
  recordPaymentTender,
  removeBillServiceItem,
} from "@/app/actions/cashier";
import {
  calculateEsoaBreakdown,
  formatPhpCurrency,
  type EsoaDiscountType,
} from "@/lib/esoa";
import type {
  CashierInvoiceItem,
  CashierServiceOption,
} from "@/utils/services/cashier";
import { StatusBadge } from "@/components/primitives";
import { PrintableEsoa } from "@/components/cashier/printable-esoa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface EsoaInspectorProps {
  invoice: CashierInvoiceItem;
  services: CashierServiceOption[];
  onRefresh: () => void;
}

const TENDER_METHODS = ["CASH", "CARD", "GCASH", "MAYA", "BANK_TRANSFER"] as const;

export function EsoaInspector({ invoice, services, onRefresh }: EsoaInspectorProps) {
  const [discountType, setDiscountType] = useState<EsoaDiscountType>(invoice.discount_type);
  const [oscaPwdId, setOscaPwdId] = useState(invoice.osca_pwd_id ?? "");
  const [clinicDiscount, setClinicDiscount] = useState(
    invoice.discount_type === "CLINIC" ? String(invoice.discount) : "0"
  );
  const [philhealthAmount, setPhilhealthAmount] = useState(String(invoice.philhealth_amount));
  const [hmoProvider, setHmoProvider] = useState(invoice.hmo_provider ?? "");
  const [hmoLoaNumber, setHmoLoaNumber] = useState(invoice.hmo_loa_number ?? "");
  const [hmoCoveredAmount, setHmoCoveredAmount] = useState(String(invoice.hmo_covered_amount));

  const [tenderMethod, setTenderMethod] = useState<(typeof TENDER_METHODS)[number]>("CASH");
  const [tenderAmount, setTenderAmount] = useState(
    invoice.breakdown.balanceDue > 0 ? invoice.breakdown.balanceDue.toFixed(2) : ""
  );
  const [tenderRef, setTenderRef] = useState("");

  const [newServiceId, setNewServiceId] = useState(services[0]?.id?.toString() ?? "");
  const [newServiceQty, setNewServiceQty] = useState("1");
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const [isPending, startTransition] = useTransition();

  const liveBreakdown = useMemo(
    () =>
      calculateEsoaBreakdown({
        grossAmount: invoice.total_amount,
        discountType,
        clinicDiscount: Number(clinicDiscount) || 0,
        philhealthAmount: Number(philhealthAmount) || 0,
        hmoCoveredAmount: Number(hmoCoveredAmount) || 0,
        amountPaid: invoice.amount_paid,
      }),
    [
      clinicDiscount,
      discountType,
      hmoCoveredAmount,
      invoice.amount_paid,
      invoice.total_amount,
      philhealthAmount,
    ]
  );

  const handleSaveAdjustments = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await applyEsoaAdjustments({
        paymentId: invoice.id,
        discountType,
        oscaPwdId: oscaPwdId.trim() || undefined,
        clinicDiscount: Number(clinicDiscount) || 0,
        philhealthAmount: Number(philhealthAmount) || 0,
        hmoProvider: hmoProvider.trim() || undefined,
        hmoLoaNumber: hmoLoaNumber.trim() || undefined,
        hmoCoveredAmount: Number(hmoCoveredAmount) || 0,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to save adjustments");
        return;
      }
      toast.success("e-SOA statutory deductions updated");
      onRefresh();
    });
  };

  const handleRecordTender = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(tenderAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      toast.error("Enter a valid positive tender amount");
      return;
    }
    startTransition(async () => {
      const res = await recordPaymentTender({
        paymentId: invoice.id,
        method: tenderMethod,
        amount: numeric,
        referenceNo: tenderRef.trim() || undefined,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to record tender");
        return;
      }
      toast.success(res.message ?? "Payment tender recorded");
      setTenderRef("");
      onRefresh();
    });
  };

  const handleAddItem = () => {
    const serviceId = Number(newServiceId);
    const quantity = Number(newServiceQty) || 1;
    if (!serviceId) return;
    startTransition(async () => {
      const res = await addBillServiceItem({
        paymentId: invoice.id,
        serviceId,
        quantity,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to add service item");
        return;
      }
      toast.success("Service added to invoice");
      onRefresh();
    });
  };

  const handleRemoveItem = (billItemId: number) => {
    startTransition(async () => {
      const res = await removeBillServiceItem(billItemId, invoice.id);
      if (!res.success) {
        toast.error(res.error ?? "Failed to remove item");
        return;
      }
      toast.success("Line item removed");
      onRefresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">{invoice.patient_name}</h3>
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
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            {invoice.soa_number ?? `SOA-PENDING-${invoice.id}`} · Receipt #{invoice.receipt_number} · Appt #{invoice.appointment_id}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowPrintPreview((v) => !v)}
          className="gap-1.5"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>{showPrintPreview ? "Hide Print View" : "Print e-SOA"}</span>
        </Button>
      </div>

      {showPrintPreview ? (
        <PrintableEsoa
          invoice={{
            ...invoice,
            discount_type: discountType,
            osca_pwd_id: oscaPwdId || null,
            philhealth_amount: Number(philhealthAmount) || 0,
            hmo_provider: hmoProvider || null,
            hmo_loa_number: hmoLoaNumber || null,
            hmo_covered_amount: Number(hmoCoveredAmount) || 0,
            breakdown: liveBreakdown,
          }}
        />
      ) : (
        <>
          <div className="space-y-2.5">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              Itemized Charges
            </Label>
            <div className="rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="p-2.5 font-medium">Service</th>
                    <th className="p-2.5 text-right font-medium">Qty</th>
                    <th className="p-2.5 text-right font-medium">Total</th>
                    <th className="w-10 p-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {invoice.bills.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-3 text-muted-foreground">
                        No itemized services yet. Base encounter amount:{" "}
                        <span className="font-mono">{formatPhpCurrency(invoice.total_amount)}</span>
                      </td>
                    </tr>
                  ) : (
                    invoice.bills.map((bill) => (
                      <tr key={bill.id} className="border-b border-border/60 last:border-b-0">
                        <td className="p-2.5 text-foreground">{bill.service_name}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">{bill.quantity}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">
                          {formatPhpCurrency(bill.total_cost)}
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(bill.id)}
                            disabled={isPending}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label={`Remove ${bill.service_name}`}
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {services.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="min-w-[200px] flex-1">
                  <Select value={newServiceId} onValueChange={setNewServiceId}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Add service..." />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.service_name} ({formatPhpCurrency(s.price)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={newServiceQty}
                  onChange={(e) => setNewServiceQty(e.target.value)}
                  className="h-8 w-16 font-mono text-xs"
                  aria-label="Service quantity"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddItem}
                  disabled={isPending}
                  className="h-8 gap-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveAdjustments} className="space-y-3 rounded-lg border border-border p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Receipt className="h-4 w-4" aria-hidden="true" />
              Statutory Discounts & Deductions (RA 9994 / RA 10754)
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="esoa-discount-type" className="text-xs">
                  Discount Type
                </Label>
                <Select
                  value={discountType}
                  onValueChange={(val) => setDiscountType(val as EsoaDiscountType)}
                >
                  <SelectTrigger id="esoa-discount-type" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None (Regular)</SelectItem>
                    <SelectItem value="SENIOR_CITIZEN">Senior Citizen (20% VAT-Exempt)</SelectItem>
                    <SelectItem value="PWD">PWD (20% VAT-Exempt)</SelectItem>
                    <SelectItem value="CLINIC">Clinic Discount (Fixed PHP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(discountType === "SENIOR_CITIZEN" || discountType === "PWD") && (
                <div className="space-y-1">
                  <Label htmlFor="esoa-osca-id" className="text-xs">
                    OSCA / PWD ID Number
                  </Label>
                  <Input
                    id="esoa-osca-id"
                    value={oscaPwdId}
                    onChange={(e) => setOscaPwdId(e.target.value)}
                    placeholder="Required for 20% VAT-exempt"
                    className="h-9 font-mono text-xs"
                    required
                  />
                </div>
              )}

              {discountType === "CLINIC" && (
                <div className="space-y-1">
                  <Label htmlFor="esoa-clinic-discount" className="text-xs">
                    Clinic Discount (PHP)
                  </Label>
                  <Input
                    id="esoa-clinic-discount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={clinicDiscount}
                    onChange={(e) => setClinicDiscount(e.target.value)}
                    className="h-9 font-mono text-xs tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="esoa-philhealth" className="text-xs">
                  PhilHealth (PHP)
                </Label>
                <Input
                  id="esoa-philhealth"
                  type="number"
                  step="0.01"
                  min="0"
                  value={philhealthAmount}
                  onChange={(e) => setPhilhealthAmount(e.target.value)}
                  className="h-9 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="esoa-hmo-provider" className="text-xs">
                  HMO Provider
                </Label>
                <Input
                  id="esoa-hmo-provider"
                  value={hmoProvider}
                  onChange={(e) => setHmoProvider(e.target.value)}
                  placeholder="Maxicare, Intellicare..."
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="esoa-hmo-amount" className="text-xs">
                  HMO LOA Coverage (PHP)
                </Label>
                <Input
                  id="esoa-hmo-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={hmoCoveredAmount}
                  onChange={(e) => setHmoCoveredAmount(e.target.value)}
                  className="h-9 font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="esoa-hmo-loa" className="text-xs">
                HMO LOA Reference No.
              </Label>
              <Input
                id="esoa-hmo-loa"
                value={hmoLoaNumber}
                onChange={(e) => setHmoLoaNumber(e.target.value)}
                placeholder="Optional LOA authorization number"
                className="h-9 font-mono text-xs"
              />
            </div>

            <div className="space-y-1 rounded-md bg-muted/40 p-3 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross Amount</span>
                <span>{formatPhpCurrency(liveBreakdown.grossAmount)}</span>
              </div>
              {liveBreakdown.vatExemptAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">12% VAT Exempt</span>
                  <span>-{formatPhpCurrency(liveBreakdown.vatExemptAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Statutory / Clinic Discount</span>
                <span>-{formatPhpCurrency(liveBreakdown.statutoryDiscount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">PhilHealth + HMO</span>
                <span>
                  -{formatPhpCurrency(liveBreakdown.philhealthAmount + liveBreakdown.hmoCoveredAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-semibold text-foreground">
                <span>Net Out-of-Pocket</span>
                <span>{formatPhpCurrency(liveBreakdown.netPayable)}</span>
              </div>
              <div className="flex justify-between text-foreground">
                <span>Remaining Balance Due</span>
                <span>{formatPhpCurrency(liveBreakdown.balanceDue)}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" variant="secondary" disabled={isPending}>
                Save e-SOA Adjustments
              </Button>
            </div>
          </form>

          <form onSubmit={handleRecordTender} className="space-y-3 rounded-lg border border-border p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Record Split-Tender Payment
            </div>

            {invoice.tenders.length > 0 && (
              <div className="space-y-1 rounded-md bg-muted/40 p-2.5 text-xs font-mono tabular-nums">
                {invoice.tenders.map((t) => (
                  <div key={t.id} className="flex justify-between">
                    <span>
                      {t.method}
                      {t.reference_no ? ` · ${t.reference_no}` : ""}
                    </span>
                    <span>{formatPhpCurrency(t.amount)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="tender-method" className="text-xs">
                  Method
                </Label>
                <Select
                  value={tenderMethod}
                  onValueChange={(v) => setTenderMethod(v as (typeof TENDER_METHODS)[number])}
                >
                  <SelectTrigger id="tender-method" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TENDER_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m.replaceAll("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tender-amount" className="text-xs">
                  Amount (PHP)
                </Label>
                <Input
                  id="tender-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={tenderAmount}
                  onChange={(e) => setTenderAmount(e.target.value)}
                  placeholder="0.00"
                  className="h-9 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tender-ref" className="text-xs">
                  Reference No.
                </Label>
                <Input
                  id="tender-ref"
                  value={tenderRef}
                  onChange={(e) => setTenderRef(e.target.value)}
                  placeholder="GCash / Card ref"
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={isPending || liveBreakdown.balanceDue <= 0}
              >
                {liveBreakdown.balanceDue <= 0 ? "Settled in Full" : "Record Payment Tender"}
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
