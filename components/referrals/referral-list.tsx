"use client";

import { format } from "date-fns";
import { ArrowRight, Calendar, FileHeart } from "lucide-react";
import { ReferralStatus, ReferralUrgency } from "@prisma/client";
import {
  DataTableShell,
  EmptyState,
  StatusBadge,
  type StatusBadgeVariant,
  UserCell,
} from "@/components/primitives";
import { Button } from "@/components/ui/button";
import {
  formatDepartmentName,
  REFERRAL_STATUS_META,
  REFERRAL_URGENCY_META,
  type ReferralRecord,
} from "./types";

interface ReferralListProps {
  referrals: ReferralRecord[];
  direction: "inbox" | "outbox";
  hasActiveFilters: boolean;
  onSelect: (referral: ReferralRecord) => void;
  onResetFilters: () => void;
  toolbar?: React.ReactNode;
}

const STATUS_BADGE_VARIANT: Record<ReferralStatus, StatusBadgeVariant> = {
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
  COMPLETED: "info",
  CANCELLED: "neutral",
};

const URGENCY_BADGE_VARIANT: Record<ReferralUrgency, StatusBadgeVariant> = {
  ROUTINE: "info",
  URGENT: "warning",
  EMERGENCY: "danger",
};

export function ReferralList({
  referrals,
  direction,
  hasActiveFilters,
  onSelect,
  onResetFilters,
  toolbar,
}: ReferralListProps) {
  const emptyState = (
    <EmptyState
      icon={<FileHeart className="size-6" />}
      title={
        hasActiveFilters
          ? "No referrals match your current filters"
          : direction === "inbox"
            ? "No incoming referrals yet"
            : "No sent referrals yet"
      }
      description={
        hasActiveFilters
          ? "Try broadening your search terms or clearing active status and urgency filters."
          : direction === "inbox"
            ? "Referrals addressed to you from other clinicians will appear here for review."
            : "Referrals you initiate from patient charts or encounters will appear in your outbox."
      }
      action={
        hasActiveFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
          >
            Reset filters
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <DataTableShell
      toolbar={toolbar}
      isEmpty={referrals.length === 0}
      emptyState={emptyState}
    >
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-border bg-surface-subtle/60 text-xs font-medium text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3">
              Patient & Ref #
            </th>
            <th scope="col" className="px-4 py-3">
              Clinical Reason
            </th>
            <th scope="col" className="px-4 py-3">
              {direction === "inbox" ? "From" : "Destination"}
            </th>
            <th scope="col" className="px-4 py-3">
              Priority & Status
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {referrals.map((referral) => {
            const statusMeta = REFERRAL_STATUS_META[referral.status];
            const urgencyMeta = REFERRAL_URGENCY_META[referral.urgency];
            const patientName = `${referral.patient.first_name} ${referral.patient.last_name}`;
            const counterpartLabel =
              direction === "inbox"
                ? referral.referring_doctor?.name ?? "Referring Physician"
                : referral.referred_to_doctor?.name ??
                  referral.external_doctor_name ??
                  formatDepartmentName(referral.referred_department);
            const createdDate = new Date(referral.created_at);
            const formattedDate = Number.isNaN(createdDate.getTime())
              ? "—"
              : format(createdDate, "MMM d, yyyy");

            return (
              <tr
                key={referral.id}
                className="transition-colors hover:bg-surface-subtle/50"
              >
                <td className="px-4 py-3 align-top">
                  <UserCell
                    name={patientName}
                    meta={referral.referral_number}
                    avatarUrl={referral.patient.img}
                    scrubTone="patient"
                    size="sm"
                  />
                </td>
                <td className="max-w-[260px] px-4 py-3 align-top">
                  <p className="line-clamp-2 text-xs font-medium text-foreground">
                    {referral.reason_for_referral}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 font-clinical text-[11px] text-muted-foreground">
                    <Calendar className="size-3" aria-hidden="true" />
                    {formattedDate}
                  </p>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="text-xs font-medium text-foreground">
                    {counterpartLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatDepartmentName(referral.referred_department)}
                  </p>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      variant={URGENCY_BADGE_VARIANT[referral.urgency]}
                      dot
                    >
                      {urgencyMeta.label}
                    </StatusBadge>
                    <StatusBadge
                      variant={STATUS_BADGE_VARIANT[referral.status]}
                    >
                      {statusMeta.label}
                    </StatusBadge>
                  </div>
                </td>
                <td className="px-4 py-3 text-right align-top">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(referral)}
                    className="min-h-[38px] gap-1.5"
                  >
                    Review Referral
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DataTableShell>
  );
}
