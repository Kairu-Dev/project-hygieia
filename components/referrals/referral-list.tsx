"use client";

import { format } from "date-fns";
import { ArrowRight, Calendar, FileHeart } from "lucide-react";
import { ProfileImage } from "@/components/profile-image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
}

export function ReferralList({
  referrals,
  direction,
  hasActiveFilters,
  onSelect,
  onResetFilters,
}: ReferralListProps) {
  if (referrals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle px-6 py-12 text-center">
        <FileHeart
          className="mb-3 size-8 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-foreground">
          {hasActiveFilters
            ? "No referrals match your current filters"
            : direction === "inbox"
              ? "No incoming referrals yet"
              : "No sent referrals yet"}
        </p>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {hasActiveFilters
            ? "Try broadening your search terms or clearing active status and urgency filters."
            : direction === "inbox"
              ? "Referrals addressed to you from other clinicians will appear here for review."
              : "Referrals you initiate from patient appointments will appear in your outbox."}
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-4"
          >
            Reset filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {referrals.map((referral) => {
        const statusMeta = REFERRAL_STATUS_META[referral.status];
        const urgencyMeta = REFERRAL_URGENCY_META[referral.urgency];
        const StatusIcon = statusMeta.icon;
        const patientName = `${referral.patient.first_name} ${referral.patient.last_name}`;
        const counterpartLabel =
          direction === "inbox"
            ? `From ${referral.referring_doctor?.name ?? "Referring Physician"}`
            : `To ${
                referral.referred_to_doctor?.name ??
                referral.external_doctor_name ??
                formatDepartmentName(referral.referred_department)
              }`;
        const createdDate = new Date(referral.created_at);
        const formattedDate = Number.isNaN(createdDate.getTime())
          ? "—"
          : format(createdDate, "MMM d, yyyy");

        return (
          <article
            key={referral.id}
            className="flex flex-col gap-3 p-4 transition-colors hover:bg-surface-subtle/60 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <ProfileImage
                url={referral.patient.img ?? undefined}
                name={patientName}
                className="size-10 shrink-0"
                bgColor={referral.patient.colorCode ?? undefined}
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {patientName}
                  </span>
                  <span className="font-clinical text-xs text-muted-foreground">
                    {referral.referral_number}
                  </span>
                  <span className={cn("status-badge px-2 py-0.5 text-[11px]", urgencyMeta.badgeClass)}>
                    {urgencyMeta.label}
                  </span>
                  <span className={cn("status-badge px-2 py-0.5 text-[11px]", statusMeta.badgeClass)}>
                    <StatusIcon className="size-3" aria-hidden="true" />
                    {statusMeta.label}
                  </span>
                </div>

                <p className="line-clamp-1 text-xs text-foreground">
                  {referral.reason_for_referral}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{formatDepartmentName(referral.referred_department)}</span>
                  <span>·</span>
                  <span>{counterpartLabel}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-clinical">
                    <Calendar className="size-3" aria-hidden="true" />
                    {formattedDate}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSelect(referral)}
                className="min-h-[40px] gap-1.5"
              >
                Review Referral
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
