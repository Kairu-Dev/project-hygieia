"use client";

import { ReferralWorkspace } from "@/components/referrals/referral-workspace";

interface ReferralManagerProps {
  doctorId: string;
}

export default function ReferralManager({ doctorId }: ReferralManagerProps) {
  return <ReferralWorkspace doctorId={doctorId} />;
}
