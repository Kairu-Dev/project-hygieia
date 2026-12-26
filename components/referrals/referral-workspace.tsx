"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReferralStatus } from "@prisma/client";
import { Inbox, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getDoctorReferrals,
  type ReferralStatusUpdateNotes,
  updateReferralStatus,
} from "@/utils/services/referral-utils";
import { ReferralDetailPanel } from "./referral-detail-panel";
import { ReferralFilters } from "./referral-filters";
import { ReferralKpiStrip } from "./referral-kpi-strip";
import { ReferralList } from "./referral-list";
import {
  computeReferralKpis,
  DEFAULT_REFERRAL_FILTERS,
  type ReferralFilterState,
  type ReferralRecord,
} from "./types";

interface ReferralWorkspaceProps {
  doctorId: string;
}

export function ReferralWorkspace({ doctorId }: ReferralWorkspaceProps) {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<"inbox" | "outbox">("inbox");
  const [filters, setFilters] = useState<ReferralFilterState>(
    DEFAULT_REFERRAL_FILTERS
  );
  const [selected, setSelected] = useState<ReferralRecord | null>(null);

  const fetchReferralsData = useCallback(async () => {
    try {
      const response = await getDoctorReferrals(doctorId);
      if (response.success && Array.isArray(response.data)) {
        return response.data;
      }
      toast.error(response.message ?? "Unable to load referrals");
      return null;
    } catch {
      toast.error("Unable to load referrals");
      return null;
    }
  }, [doctorId]);

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchReferralsData();
      if (data) setReferrals(data);
    } finally {
      setLoading(false);
    }
  }, [fetchReferralsData]);

  useEffect(() => {
    let cancelled = false;
    void fetchReferralsData()
      .then((data) => {
        if (cancelled) return;
        if (data) setReferrals(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchReferralsData]);

  const kpis = useMemo(() => computeReferralKpis(referrals), [referrals]);

  const departments = useMemo(() => {
    const unique = new Set<string>();
    for (const item of referrals) {
      if (item.referred_department) unique.add(item.referred_department);
    }
    return Array.from(unique).sort();
  }, [referrals]);

  const inboxAll = useMemo(
    () => referrals.filter((r) => r.referred_to_doctor_id === doctorId),
    [referrals, doctorId]
  );

  const outboxAll = useMemo(
    () => referrals.filter((r) => r.referring_doctor_id === doctorId),
    [referrals, doctorId]
  );

  const applyFilters = useCallback(
    (items: ReferralRecord[]) => {
      const q = filters.search.trim().toLowerCase();
      return items.filter((item) => {
        if (filters.status !== "ALL" && item.status !== filters.status) {
          return false;
        }
        if (filters.urgency !== "ALL" && item.urgency !== filters.urgency) {
          return false;
        }
        if (
          filters.department !== "ALL" &&
          item.referred_department !== filters.department
        ) {
          return false;
        }
        if (q) {
          const haystack = [
            item.referral_number,
            item.patient.first_name,
            item.patient.last_name,
            item.referred_department,
            item.reason_for_referral,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        }
        return true;
      });
    },
    [filters]
  );

  const filteredInbox = useMemo(
    () => applyFilters(inboxAll),
    [applyFilters, inboxAll]
  );
  const filteredOutbox = useMemo(
    () => applyFilters(outboxAll),
    [applyFilters, outboxAll]
  );

  const hasActiveFilters =
    filters.search !== DEFAULT_REFERRAL_FILTERS.search ||
    filters.status !== DEFAULT_REFERRAL_FILTERS.status ||
    filters.urgency !== DEFAULT_REFERRAL_FILTERS.urgency ||
    filters.department !== DEFAULT_REFERRAL_FILTERS.department;

  const handleResetFilters = () => setFilters(DEFAULT_REFERRAL_FILTERS);

  const handleStatusUpdate = async (
    referralId: number,
    nextStatus: ReferralStatus,
    notes?: ReferralStatusUpdateNotes
  ): Promise<boolean> => {
    setUpdating(true);
    try {
      const response = await updateReferralStatus(
        String(referralId),
        nextStatus,
        notes
      );

      if (!response.success) {
        toast.error(response.message ?? "Failed to update referral status");
        return false;
      }

      const trimmedFeedback = notes?.receiving_doctor_feedback?.trim();
      const trimmedOutcome = notes?.outcome_notes?.trim();

      setReferrals((prev) =>
        prev.map((item) =>
          item.id === referralId
            ? {
                ...item,
                status: nextStatus,
                receiving_doctor_feedback:
                  trimmedFeedback || item.receiving_doctor_feedback,
                outcome_notes: trimmedOutcome || item.outcome_notes,
              }
            : item
        )
      );
      setSelected(null);
      toast.success(`Referral marked as ${nextStatus.toLowerCase()}`);
      return true;
    } catch {
      toast.error("Failed to update referral status");
      return false;
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-14 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            HERMES Referral Workspace
          </h2>
          <p className="text-xs text-muted-foreground">
            Track incoming specialist consults and outgoing patient referrals
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadReferrals}
          className="gap-1.5"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <ReferralKpiStrip counts={kpis} />

      <ReferralFilters
        filters={filters}
        departments={departments}
        onChange={setFilters}
        onReset={handleResetFilters}
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (value === "inbox" || value === "outbox") {
            setActiveTab(value);
          }
        }}
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="inbox" className="gap-2">
            <Inbox className="size-4" aria-hidden="true" />
            Inbox (Received)
            <span className="rounded-full bg-muted px-2 py-0.5 font-clinical text-xs">
              {filteredInbox.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="outbox" className="gap-2">
            <Send className="size-4" aria-hidden="true" />
            Outbox (Sent)
            <span className="rounded-full bg-muted px-2 py-0.5 font-clinical text-xs">
              {filteredOutbox.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="mt-4">
          <ReferralList
            referrals={filteredInbox}
            direction="inbox"
            hasActiveFilters={hasActiveFilters}
            onSelect={setSelected}
            onResetFilters={handleResetFilters}
          />
        </TabsContent>

        <TabsContent value="outbox" className="mt-4">
          <ReferralList
            referrals={filteredOutbox}
            direction="outbox"
            hasActiveFilters={hasActiveFilters}
            onSelect={setSelected}
            onResetFilters={handleResetFilters}
          />
        </TabsContent>
      </Tabs>

      <ReferralDetailPanel
        key={selected?.id ?? "closed"}
        referral={selected}
        doctorId={doctorId}
        isUpdating={updating}
        onClose={() => setSelected(null)}
        onUpdateStatus={handleStatusUpdate}
      />
    </div>
  );
}
