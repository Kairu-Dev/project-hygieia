"use client";

import { useState, useTransition } from "react";
import { ShieldCheck, WarningCircle } from "@phosphor-icons/react";
import { verifyReferralShareAccess } from "@/app/actions/referral-share";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type VerifiedBrief = Extract<
  Awaited<ReturnType<typeof verifyReferralShareAccess>>,
  { success: true }
>["data"];

export function ReferralShareGate({ token }: { token: string }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [brief, setBrief] = useState<VerifiedBrief | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await verifyReferralShareAccess({ token, pin });
      if (!res.success) {
        setError(res.error);
        return;
      }
      setBrief(res.data);
    });
  };

  if (brief) {
    return (
      <article className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Verified Portable Clinical Brief
            </p>
            <h1 className="mt-1 text-xl font-semibold text-foreground">
              {brief.referralNumber}
            </h1>
            <p className="text-xs text-muted-foreground">
              {brief.department} · {brief.urgency} · Referred by {brief.referringDoctor.name}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-right text-xs">
            <p className="font-medium text-foreground">{brief.patientSummary.displayName}</p>
            <p className="text-muted-foreground">
              {brief.patientSummary.gender} · {brief.patientSummary.age} yrs
            </p>
          </div>
        </header>

        <section className="space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Reason for Referral
            </p>
            <p className="text-foreground">{brief.reasonForReferral}</p>
          </div>
          {brief.diagnosis && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Diagnosis
              </p>
              <p className="text-foreground">{brief.diagnosis}</p>
            </div>
          )}
          {brief.allergies && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              <p className="text-xs font-semibold uppercase">Allergies</p>
              <p>{brief.allergies}</p>
            </div>
          )}
          {brief.currentMedications && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Current Medications
              </p>
              <p className="text-foreground">{brief.currentMedications}</p>
            </div>
          )}
        </section>

        {brief.pinnedLabs.length > 0 && (
          <section className="space-y-2 border-t border-border pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Pinned Laboratory Results
            </h2>
            <div className="space-y-1.5">
              {brief.pinnedLabs.map((lab) => (
                <div
                  key={lab.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <span className="font-medium text-foreground">{lab.name}</span>
                  <span className="font-mono tabular-nums">
                    {lab.result ?? "Pending"} {lab.unit ?? ""}
                    {lab.isFlagged ? " (Flagged)" : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {brief.pinnedFindings.length > 0 && (
          <section className="space-y-2 border-t border-border pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Pinned Anatomical Findings
            </h2>
            <div className="space-y-1.5">
              {brief.pinnedFindings.map((finding) => (
                <div
                  key={finding.id}
                  className="rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <p className="font-medium text-foreground">
                    {finding.label} ({finding.bodyRegion.replaceAll("_", " ")})
                  </p>
                  {finding.notes && <p className="text-muted-foreground">{finding.notes}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="border-t border-border pt-3 text-[11px] text-muted-foreground">
          RA 10173 Patient Consent Recorded:{" "}
          {new Date(brief.consentRecordedAt).toLocaleString("en-PH")} · Read-only portable handoff.
        </footer>
      </article>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
    >
      <div className="space-y-1">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Hygieia HERMES Handoff
        </p>
        <h1 className="text-xl font-semibold text-foreground">Enter 6-Digit PIN</h1>
        <p className="text-xs text-muted-foreground">
          This clinical referral brief is protected under RA 10173. Enter the one-time verification PIN provided by the patient or referring clinic.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="share-pin">Verification PIN</Label>
        <Input
          id="share-pin"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          className="text-center font-mono text-lg tracking-[0.4em]"
          required
        />
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
          <WarningCircle className="h-4 w-4" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      <Button type="submit" className="w-full" disabled={isPending || pin.length !== 6}>
        {isPending ? "Verifying..." : "Unlock Referral Brief"}
      </Button>
    </form>
  );
}
