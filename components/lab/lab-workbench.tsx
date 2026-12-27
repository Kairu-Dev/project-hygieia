"use client";

import { useMemo, useState } from "react";
import { Flask, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import type { LabQueueItem } from "@/utils/services/lab";
import { sortLabQueueItems } from "@/lib/lab-utils";
import { BentoPanel, EmptyState, StatusBadge } from "@/components/primitives";
import { Input } from "@/components/ui/input";
import { LabResultInspector } from "@/components/lab/lab-result-inspector";
import { cn } from "@/lib/utils";

export interface LabWorkbenchProps {
  initialItems: LabQueueItem[];
}

type StatusFilter = "ALL" | "ACTIVE" | "PENDING" | "IN_PROGRESS" | "VERIFIED" | "FLAGGED";
type UrgencyFilter = "ALL" | "STAT" | "URGENT" | "ROUTINE";

export function LabWorkbench({ initialItems }: LabWorkbenchProps) {
  const [items, setItems] = useState<LabQueueItem[]>(initialItems);
  const [selectedId, setSelectedId] = useState<number | null>(initialItems[0]?.id ?? null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ACTIVE");
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>("ALL");
  const [search, setSearch] = useState("");

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter === "ACTIVE" && item.specimen_status === "VERIFIED") return false;
      if (statusFilter === "PENDING" && item.specimen_status !== "PENDING_COLLECTION") return false;
      if (
        statusFilter === "IN_PROGRESS" &&
        item.specimen_status !== "COLLECTED" &&
        item.specimen_status !== "PROCESSING"
      ) {
        return false;
      }
      if (statusFilter === "VERIFIED" && item.specimen_status !== "VERIFIED") return false;
      if (statusFilter === "FLAGGED" && !item.is_flagged) return false;
      if (urgencyFilter !== "ALL" && item.urgency !== urgencyFilter) return false;
      if (query) {
        const hay = `${item.service_name} ${item.patient_name} ${item.id}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    return sortLabQueueItems(list);
  }, [items, search, statusFilter, urgencyFilter]);

  const selectedItem =
    items.find((item) => item.id === selectedId) ?? filteredItems[0] ?? null;

  const handleUpdated = (updated: Partial<LabQueueItem> & { id: number }) => {
    setItems((prev) =>
      sortLabQueueItems(
        prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row))
      )
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        <BentoPanel
          title="Diagnostic Queue"
          subtitle={`${filteredItems.length} order${filteredItems.length === 1 ? "" : "s"} shown`}
          icon={<Flask className="h-4 w-4" weight="duotone" />}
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
                placeholder="Search patient, test, or order #"
                className="pl-8"
                aria-label="Search lab queue"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status filter">
              {(["ACTIVE", "PENDING", "IN_PROGRESS", "VERIFIED", "FLAGGED", "ALL"] as StatusFilter[]).map(
                (filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                      statusFilter === filter
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {filter.replaceAll("_", " ")}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Urgency filter">
              {(["ALL", "STAT", "URGENT", "ROUTINE"] as UrgencyFilter[]).map((urgency) => (
                <button
                  key={urgency}
                  type="button"
                  onClick={() => setUrgencyFilter(urgency)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    urgencyFilter === urgency
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {urgency}
                </button>
              ))}
            </div>

            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {filteredItems.length === 0 ? (
                <EmptyState
                  icon={<Flask className="h-5 w-5" weight="duotone" />}
                  title="No matching lab orders"
                  description="Adjust your filters to view pending or verified specimens."
                />
              ) : (
                filteredItems.map((item) => {
                  const active = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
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
                            {item.service_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.patient_name} · #{item.id}
                          </p>
                        </div>
                        <StatusBadge
                          variant={
                            item.urgency === "STAT"
                              ? "danger"
                              : item.urgency === "URGENT"
                                ? "warning"
                                : "neutral"
                          }
                          dot
                        >
                          {item.urgency}
                        </StatusBadge>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>{item.specimen_status.replaceAll("_", " ")}</span>
                        {item.is_flagged && (
                          <span className="inline-flex items-center gap-1 font-medium text-destructive">
                            <WarningCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Flagged
                          </span>
                        )}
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
          title="Result Inspector"
          subtitle="Track specimen lifecycle, enter structured Value / Norm, and verify"
          icon={<Flask className="h-4 w-4" weight="duotone" />}
        >
          {selectedItem ? (
            <LabResultInspector
              key={selectedItem.id}
              item={selectedItem}
              onUpdated={handleUpdated}
            />
          ) : (
            <EmptyState
              icon={<Flask className="h-6 w-6" weight="duotone" />}
              title="Select a laboratory order"
              description="Choose an order from the queue to update specimen status or verify diagnostic results."
            />
          )}
        </BentoPanel>
      </div>
    </div>
  );
}
