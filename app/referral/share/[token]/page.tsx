import { ReferralShareGate } from "@/components/referrals/referral-share-gate";

export const dynamic = "force-dynamic";

export default async function ReferralSharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-12">
      <ReferralShareGate token={token} />
    </main>
  );
}
