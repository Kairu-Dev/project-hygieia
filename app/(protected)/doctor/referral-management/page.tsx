"use client";

import React from "react";
import { useAuth } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";
import { ReferralWorkspace } from "@/components/referrals/referral-workspace";

export default function ReferralManagementPage() {
  const { userId } = useAuth();
  const searchParams = useSearchParams();

  const patientId = searchParams.get("patientId")?.trim() ?? "";
  const patientName = searchParams.get("patientName")?.trim() ?? undefined;
  const allergies = searchParams.get("allergies")?.trim() ?? undefined;
  const summary = searchParams.get("summary")?.trim() ?? undefined;

  const initialPrefill = patientId
    ? { patientId, patientName, allergies, summary }
    : undefined;

  return (
    <div className="mx-auto max-w-7xl">
      {userId ? (
        <ReferralWorkspace
          doctorId={userId}
          initialPrefill={initialPrefill}
          autoOpenCreate={Boolean(patientId)}
        />
      ) : (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            Loading user information...
          </p>
        </div>
      )}
    </div>
  );
}
