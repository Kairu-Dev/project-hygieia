"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface PrintableReferralBriefProps {
  referralNumber: string;
  department: string;
  urgency: string;
  patientName: string;
  referringDoctorName: string;
  reasonForReferral: string;
  diagnosis?: string | null;
  allergies?: string | null;
  currentMedications?: string | null;
  shareUrl?: string | null;
  oneTimePin?: string | null;
  expiresAt?: string | null;
}

export function PrintableReferralBrief({
  referralNumber,
  department,
  urgency,
  patientName,
  referringDoctorName,
  reasonForReferral,
  diagnosis,
  allergies,
  currentMedications,
  shareUrl,
  oneTimePin,
  expiresAt,
}: PrintableReferralBriefProps) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end print:hidden">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => window.print()}
          className="gap-1.5"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print Referral Brief</span>
        </Button>
      </div>

      <article className="rounded-xl border border-border bg-white p-5 text-slate-900 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              HERMES Portable Clinical Handoff
            </p>
            <h3 className="text-lg font-semibold text-slate-900">{referralNumber}</h3>
            <p className="text-xs text-slate-600">
              {department} · {urgency} · From {referringDoctorName}
            </p>
          </div>
          {shareUrl && (
            <div className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 p-2">
              <QRCodeSVG value={shareUrl} size={88} level="M" />
              <span className="font-mono text-[10px] text-slate-500">Scan to open</span>
            </div>
          )}
        </header>

        <div className="space-y-2.5 py-3 text-xs">
          <div>
            <span className="uppercase tracking-wide text-slate-500">Patient: </span>
            <span className="font-medium text-slate-900">{patientName}</span>
          </div>
          <div>
            <p className="uppercase tracking-wide text-slate-500">Reason for Referral</p>
            <p className="text-sm text-slate-900">{reasonForReferral}</p>
          </div>
          {diagnosis && (
            <div>
              <p className="uppercase tracking-wide text-slate-500">Working Diagnosis</p>
              <p className="text-slate-800">{diagnosis}</p>
            </div>
          )}
          {allergies && (
            <div>
              <p className="uppercase tracking-wide text-rose-600">Allergies</p>
              <p className="font-medium text-rose-700">{allergies}</p>
            </div>
          )}
          {currentMedications && (
            <div>
              <p className="uppercase tracking-wide text-slate-500">Current Medications</p>
              <p className="text-slate-800">{currentMedications}</p>
            </div>
          )}
        </div>

        {(oneTimePin || expiresAt) && (
          <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
            {oneTimePin && (
              <div>
                <span className="text-slate-500">One-Time Verification PIN: </span>
                <span className="font-mono text-sm font-bold tracking-widest text-slate-900">
                  {oneTimePin}
                </span>
              </div>
            )}
            {expiresAt && (
              <span className="font-mono text-[11px] text-slate-500">
                Expires {new Date(expiresAt).toLocaleString("en-PH")}
              </span>
            )}
          </footer>
        )}
      </article>
    </div>
  );
}
