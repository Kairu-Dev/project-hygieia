"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlass, Receipt } from "@phosphor-icons/react";
import { formatPhpCurrency } from "@/lib/esoa";
import type {
  CashierInvoiceItem,
  CashierServiceOption,
} from "@/utils/services/cashier";
import { BentoPanel, EmptyState, StatusBadge } from "@/components/primitives";
import { Input } from "@/components/ui/input";
import { EsoaInspector } from "@/components/cashier/esoa-inspector";
import { cn } from "@/lib/utils";

export interface CashierDeskProps {
  initialInvoices: CashierInvoiceItem[];
  services: CashierServiceOption[];
}

type StatusFilter = "ALL" | "UNPAID" | "PART" | "PAID";

export function CashierDesk({ initialInvoices, services }: CashierDeskProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<number | null>(initialInvoices[0]?.id ?? null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return initialInvoices.filter((inv) => {
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;
      if (query) {
        const hay = `${inv.patient_name} ${inv.soa_number ?? ""} ${inv.receipt_number} ${inv.id}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [initialInvoices, search, statusFilter]);

  const selectedInvoice =
    initialInvoices.find((inv) => inv.id === selectedId) ?? filteredInvoices[0] ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        <BentoPanel
          title="Invoice Ledger"
          subtitle={`${filteredInvoices.length} statement${filteredInvoices.length === 1 ? "" : "s"}`}
          icon={<Receipt className="h-4 w-4" weight="duotone" />}
        >
          <div className="space-y-3">
            <div className="relative">
              <MagnifyingGlass
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, SOA #, or receipt #"
                className="pl-8"
                aria-label="Search invoices"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Invoice status filter">
              {(["ALL", "UNPAID", "PART", "PAID"] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                    statusFilter === status
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {filteredInvoices.length === 0 ? (
                <EmptyState
                  icon={<Receipt className="h-5 w-5" weight="duotone" />}
                  title="No matching invoices"
                  description="Adjust your status filter or search query."
                />
              ) : (
                filteredInvoices.map((inv) => {
                  const active = selectedInvoice?.id === inv.id;
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => setSelectedId(inv.id)}
                      className={cn(
                        "w-full rounded-lg border p-3 text-left transition-colors",
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card hover:bg-accent/50"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {inv.patient_name}
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {inv.soa_number ?? `INV-${inv.id}`} · #{inv.receipt_number}
                          </p>
                        </div>
                        <StatusBadge
                          variant={
                            inv.status === "PAID"
                              ? "success"
                              : inv.status === "PART"
                                ? "warning"
                                : "danger"
                          }
                          dot
                        >
                          {inv.status}
                        </StatusBadge>
                      </div>
                      <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums">
                        <span className="text-muted-foreground">
                          {inv.discount_type !== "NONE"
                            ? inv.discount_type.replaceAll("_", " ")
                            : "Regular"}
                        </span>
                        <span className="font-medium text-foreground">
                          {formatPhpCurrency(inv.breakdown.balanceDue)} due
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </BentoPanel>
      </div>

      <div className="lg:col-span-7">
        <BentoPanel
          title="e-SOA Inspector & Settlement"
          subtitle="Apply SC/PWD, PhilHealth, HMO deductions and record split tenders"
          icon={<Receipt className="h-4 w-4" weight="duotone" />}
        >
          {selectedInvoice ? (
            <EsoaInspector
              key={selectedInvoice.id}
              invoice={selectedInvoice}
              services={services}
              onRefresh={() => router.refresh()}
            />
          ) : (
            <EmptyState
              icon={<Receipt className="h-6 w-6" weight="duotone" />}
              title="Select an invoice"
              description="Choose an invoice from the ledger to inspect itemized charges or collect payment."
            />
          )}
        </BentoPanel>
      </div>
    </div>
  );
}
