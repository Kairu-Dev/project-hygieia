"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReferralStatus } from "@prisma/client";
import { Inbox, Plus, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, WorkspaceTabs } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getDoctorReferrals,
  type ReferralStatusUpdateNotes,
  updateReferralStatus,
} from "@/utils/services/referral-utils";
import {
  CreateReferralDrawer,
  type ReferralPatientPrefill,
} from "./create-referral-drawer";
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
  initialPrefill?: ReferralPatientPrefill;
  autoOpenCreate?: boolean;
}

export function ReferralWorkspace({
  doctorId,
  initialPrefill,
  autoOpenCreate = false,
}: ReferralWorkspaceProps) {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<"inbox" | "outbox">("inbox");
  const [filters, setFilters] = useState<ReferralFilterState>(
    DEFAULT_REFERRAL_FILTERS
  );
  const [selected, setSelected] = useState<ReferralRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(autoOpenCreate);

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
            <Skeleton key={idx} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-14 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="HERMES Referral Workspace"
        subtitle="Track incoming specialist consults and outgoing patient referrals"
        actions={
          <>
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
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Create Referral
            </Button>
          </>
        }
      />

      <ReferralKpiStrip counts={kpis} />

      <WorkspaceTabs
        ariaLabel="Referral direction"
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === "inbox" || tab === "outbox") {
            setActiveTab(tab);
          }
        }}
        tabs={[
          {
            id: "inbox",
            label: "Inbox (Received)",
            count: filteredInbox.length,
            icon: <Inbox className="size-4" />,
          },
          {
            id: "outbox",
            label: "Outbox (Sent)",
            count: filteredOutbox.length,
            icon: <Send className="size-4" />,
          },
        ]}
      />

      <ReferralFilters
        filters={filters}
        departments={departments}
        onChange={setFilters}
        onReset={handleResetFilters}
      />

      {activeTab === "inbox" ? (
        <ReferralList
          referrals={filteredInbox}
          direction="inbox"
          hasActiveFilters={hasActiveFilters}
          onSelect={setSelected}
          onResetFilters={handleResetFilters}
        />
      ) : (
        <ReferralList
          referrals={filteredOutbox}
          direction="outbox"
          hasActiveFilters={hasActiveFilters}
          onSelect={setSelected}
          onResetFilters={handleResetFilters}
        />
      )}

      <ReferralDetailPanel
        key={selected?.id ?? "closed"}
        referral={selected}
        doctorId={doctorId}
        isUpdating={updating}
        onClose={() => setSelected(null)}
        onUpdateStatus={handleStatusUpdate}
      />

      <CreateReferralDrawer
        open={createOpen}
        doctorId={doctorId}
        prefill={initialPrefill}
        onOpenChange={setCreateOpen}
        onCreated={loadReferrals}
      />
    </div>
  );
}
