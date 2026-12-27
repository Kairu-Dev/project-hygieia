"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Link as LinkIcon, ShieldCheck, Trash } from "@phosphor-icons/react";
import {
  generateReferralShareLink,
  revokeReferralShareLink,
  updateReferralPinsAndConsent,
} from "@/app/actions/referral-share";
import { PrintableReferralBrief } from "@/components/referrals/printable-referral-brief";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { ReferralRecord } from "./types";

export interface ReferralShareControlsProps {
  referral: ReferralRecord;
}

export function ReferralShareControls({ referral }: ReferralShareControlsProps) {
  const [consented, setConsented] = useState(false);
  const [shareData, setShareData] = useState<{
    token: string;
    pin: string;
    expiresAt: string;
    sharePath: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const shareUrl =
    shareData && typeof window !== "undefined"
      ? `${window.location.origin}${shareData.sharePath}`
      : shareData?.sharePath ?? null;

  const handleToggleConsent = (checked: boolean) => {
    setConsented(checked);
    startTransition(async () => {
      const res = await updateReferralPinsAndConsent({
        referralId: referral.id,
        patientConsent: checked,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to update RA 10173 consent");
        setConsented(!checked);
        return;
      }
      toast.success(checked ? "Patient RA 10173 consent recorded" : "Consent cleared");
    });
  };

  const handleGenerate = () => {
    startTransition(async () => {
      const res = await generateReferralShareLink(referral.id, 72);
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Unable to generate share link");
        return;
      }
      setShareData(res.data);
      toast.success("QR handoff link & one-time PIN generated");
    });
  };

  const handleRevoke = () => {
    startTransition(async () => {
      const res = await revokeReferralShareLink(referral.id);
      if (!res.success) {
        toast.error(res.error ?? "Failed to revoke share link");
        return;
      }
      setShareData(null);
      toast.success("Share link revoked");
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <div>
            <Label htmlFor={`consent-${referral.id}`} className="text-xs font-semibold">
              RA 10173 Patient Share Consent
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Required before issuing an external QR + 6-digit PIN handoff.
            </p>
          </div>
        </div>
        <Switch
          id={`consent-${referral.id}`}
          checked={consented}
          disabled={isPending}
          onCheckedChange={handleToggleConsent}
          aria-label="Toggle patient RA 10173 consent"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isPending || !consented}
          onClick={handleGenerate}
          className="gap-1.5"
        >
          <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{shareData ? "Regenerate QR & PIN" : "Generate QR & PIN"}</span>
        </Button>

        {shareData && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={isPending}
            onClick={handleRevoke}
            className="gap-1.5 text-destructive"
          >
            <Trash className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Revoke</span>
          </Button>
        )}
      </div>

      {shareData && (
        <PrintableReferralBrief
          referralNumber={referral.referral_number}
          department={referral.referred_department}
          urgency={referral.urgency}
          patientName={`${referral.patient.first_name} ${referral.patient.last_name}`}
          referringDoctorName={referral.referring_doctor?.name ?? "Clinician"}
          reasonForReferral={referral.reason_for_referral}
          diagnosis={referral.diagnosis}
          allergies={referral.allergies}
          currentMedications={referral.current_medications}
          shareUrl={shareUrl}
          oneTimePin={shareData.pin}
          expiresAt={shareData.expiresAt}
        />
      )}
    </div>
  );
}
