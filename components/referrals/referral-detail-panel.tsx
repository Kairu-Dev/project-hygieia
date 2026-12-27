"use client";

import { useState } from "react";
import { ReferralStatus, ReferralUrgency } from "@prisma/client";
import { format } from "date-fns";
import {
  KeyValueGrid,
  StatusBadge,
  type StatusBadgeVariant,
} from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ReferralShareControls } from "@/components/referrals/referral-share-controls";
import type { ReferralStatusUpdateNotes } from "@/utils/services/referral-utils";
import {
  formatDepartmentName,
  REFERRAL_STATUS_META,
  REFERRAL_URGENCY_META,
  type ReferralRecord,
} from "./types";

interface ReferralDetailPanelProps {
  referral: ReferralRecord | null;
  doctorId: string;
  isUpdating: boolean;
  onClose: () => void;
  onUpdateStatus: (
    referralId: number,
    status: ReferralStatus,
    notes?: ReferralStatusUpdateNotes
  ) => Promise<boolean>;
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

function BriefSection({ label, value }: { label: string; value?: string | null }) {
  if (!value?.trim()) return null;
  return (
    <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{value}</p>
    </div>
  );
}

export function ReferralDetailPanel({
  referral,
  doctorId,
  isUpdating,
  onClose,
  onUpdateStatus,
}: ReferralDetailPanelProps) {
  const [feedback, setFeedback] = useState("");

  if (!referral) return null;

  const statusMeta = REFERRAL_STATUS_META[referral.status];
  const urgencyMeta = REFERRAL_URGENCY_META[referral.urgency];
  const isReceivingDoctor = referral.referred_to_doctor_id === doctorId;
  const isReferringDoctor = referral.referring_doctor_id === doctorId;
  const patientName = `${referral.patient.first_name} ${referral.patient.last_name}`;

  const createdDate = new Date(referral.created_at);
  const formattedCreated = Number.isNaN(createdDate.getTime())
    ? "—"
    : format(createdDate, "MMM d, yyyy");

  const handleAction = async (nextStatus: ReferralStatus) => {
    const trimmed = feedback.trim();
    const notes: ReferralStatusUpdateNotes | undefined = trimmed
      ? nextStatus === ReferralStatus.COMPLETED
        ? { outcome_notes: trimmed }
        : { receiving_doctor_feedback: trimmed }
      : undefined;

    const updated = await onUpdateStatus(referral.id, nextStatus, notes);
    if (updated) {
      setFeedback("");
    }
  };

  return (
    <Sheet
      open={Boolean(referral)}
      onOpenChange={(open) => !open && !isUpdating && onClose()}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-xl"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle className="font-display text-lg font-bold">
              {patientName}
            </SheetTitle>
            <span className="font-clinical text-xs text-muted-foreground">
              {referral.referral_number}
            </span>
          </div>
          <SheetDescription>
            {formatDepartmentName(referral.referred_department)} ·{" "}
            {referral.referral_type} · Created {formattedCreated}
          </SheetDescription>
          <div className="flex flex-wrap gap-2 pt-2">
            <StatusBadge variant={STATUS_BADGE_VARIANT[referral.status]}>
              {statusMeta.label}
            </StatusBadge>
            <StatusBadge variant={URGENCY_BADGE_VARIANT[referral.urgency]} dot>
              {urgencyMeta.label}
            </StatusBadge>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-4 px-6 py-5">
          <KeyValueGrid
            columns={2}
            items={[
              {
                label: "Referring Clinician",
                value: (
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {referral.referring_doctor?.name ?? "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {referral.referring_doctor?.specialization ?? "General"}
                    </p>
                  </div>
                ),
              },
              {
                label: "Receiving Specialist",
                value: (
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {referral.referred_to_doctor?.name ??
                        referral.external_doctor_name ??
                        "Department Queue"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {referral.referred_to_doctor?.specialization ??
                        referral.external_facility ??
                        formatDepartmentName(referral.referred_department)}
                    </p>
                  </div>
                ),
              },
            ]}
          />

          <div className="space-y-2.5">
            <BriefSection
              label="Reason for Referral"
              value={referral.reason_for_referral}
            />
            <BriefSection label="Diagnosis" value={referral.diagnosis} />
            <BriefSection label="Symptoms" value={referral.symptoms} />
            <BriefSection
              label="Current Medications"
              value={referral.current_medications}
            />
            <BriefSection label="Allergies" value={referral.allergies} />
            <BriefSection label="Test Results" value={referral.test_results} />
            <BriefSection
              label="Clinical Notes"
              value={referral.clinical_notes}
            />
            <BriefSection
              label="Follow-Up Instructions"
              value={referral.follow_up_instructions}
            />
            <BriefSection
              label="Receiving Doctor Feedback"
              value={referral.receiving_doctor_feedback}
            />
            <BriefSection label="Outcome Notes" value={referral.outcome_notes} />
          </div>

          <ReferralShareControls referral={referral} />

          {isReceivingDoctor &&
            (referral.status === ReferralStatus.PENDING ||
              referral.status === ReferralStatus.ACCEPTED) && (
              <div className="space-y-1.5 pt-2">
                <Label htmlFor="referral-feedback-notes">
                  Feedback / Outcome Notes
                </Label>
                <Textarea
                  id="referral-feedback-notes"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Optional clinical feedback, triage scheduling instructions, or outcome summary..."
                  rows={3}
                />
              </div>
            )}
        </div>

        <SheetFooter className="flex flex-wrap gap-2 border-t border-border bg-surface-subtle/60 px-6 py-4 sm:justify-between">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>

          <div className="flex flex-wrap gap-2">
            {isReceivingDoctor && referral.status === ReferralStatus.PENDING && (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isUpdating}
                  onClick={() => handleAction(ReferralStatus.REJECTED)}
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleAction(ReferralStatus.ACCEPTED)}
                >
                  Accept Referral
                </Button>
              </>
            )}

            {isReceivingDoctor && referral.status === ReferralStatus.ACCEPTED && (
              <Button
                type="button"
                disabled={isUpdating}
                onClick={() => handleAction(ReferralStatus.COMPLETED)}
              >
                Mark Completed
              </Button>
            )}

            {isReferringDoctor && referral.status === ReferralStatus.PENDING && (
              <Button
                type="button"
                variant="outline"
                disabled={isUpdating}
                onClick={() => handleAction(ReferralStatus.CANCELLED)}
              >
                Cancel Referral
              </Button>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
