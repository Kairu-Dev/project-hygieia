"use client";

import { useState } from "react";
import { ReferralStatus } from "@prisma/client";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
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

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value?.trim()) return null;
  return (
    <div className="rounded-md border border-border bg-surface-subtle p-3">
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
    <Dialog
      open={Boolean(referral)}
      onOpenChange={(open) => !open && !isUpdating && onClose()}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader className="text-left">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="text-lg font-semibold">
              {patientName}
            </DialogTitle>
            <span className="font-clinical text-xs text-muted-foreground">
              {referral.referral_number}
            </span>
          </div>
          <DialogDescription>
            {formatDepartmentName(referral.referred_department)} · {referral.referral_type} · Created {formattedCreated}
          </DialogDescription>
          <div className="flex flex-wrap gap-2 pt-2">
            <span className={cn("status-badge", statusMeta.badgeClass)}>
              {statusMeta.label}
            </span>
            <span className={cn("status-badge", urgencyMeta.badgeClass)}>
              {urgencyMeta.label}
            </span>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-surface-subtle p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Referring Clinician
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {referral.referring_doctor?.name ?? "—"}
              </p>
              <p className="text-xs text-muted-foreground">
                {referral.referring_doctor?.specialization ?? "General"}
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-subtle p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Receiving Specialist
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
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
          </div>

          <DetailRow label="Reason for Referral" value={referral.reason_for_referral} />
          <DetailRow label="Diagnosis" value={referral.diagnosis} />
          <DetailRow label="Symptoms" value={referral.symptoms} />
          <DetailRow label="Current Medications" value={referral.current_medications} />
          <DetailRow label="Allergies" value={referral.allergies} />
          <DetailRow label="Test Results" value={referral.test_results} />
          <DetailRow label="Clinical Notes" value={referral.clinical_notes} />
          <DetailRow label="Follow-Up Instructions" value={referral.follow_up_instructions} />
          <DetailRow
            label="Receiving Doctor Feedback"
            value={referral.receiving_doctor_feedback}
          />
          <DetailRow label="Outcome Notes" value={referral.outcome_notes} />

          {isReceivingDoctor &&
            (referral.status === ReferralStatus.PENDING ||
              referral.status === ReferralStatus.ACCEPTED) && (
              <div className="space-y-1.5 pt-1">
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

        <DialogFooter className="flex flex-wrap gap-2 sm:justify-between">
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
