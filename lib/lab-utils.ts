export function evaluateLabOutOfRange(
  result: string,
  normMin?: number,
  normMax?: number
): boolean {
  const numeric = Number(result.trim());
  if (!Number.isFinite(numeric) || result.trim() === "") return false;
  if (normMin !== undefined && numeric < normMin) return true;
  if (normMax !== undefined && numeric > normMax) return true;
  return false;
}

const URGENCY_RANK: Record<string, number> = {
  STAT: 0,
  URGENT: 1,
  ROUTINE: 2,
};

export function sortLabQueueItems<
  T extends { urgency: string; created_at: string; specimen_status: string }
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aDone = a.specimen_status === "VERIFIED" ? 1 : 0;
    const bDone = b.specimen_status === "VERIFIED" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const aRank = URGENCY_RANK[a.urgency] ?? 2;
    const bRank = URGENCY_RANK[b.urgency] ?? 2;
    if (aRank !== bRank) return aRank - bRank;

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}
