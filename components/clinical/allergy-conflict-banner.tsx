import { WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const NO_ALLERGY_VALUES = new Set([
  "",
  "none",
  "n/a",
  "na",
  "nil",
  "nka",
  "nkda",
  "no known allergies",
  "no known drug allergies",
]);

export interface AllergyConflictBannerProps {
  allergies?: string | null;
  contextLabel?: string;
  className?: string;
}

export function normalizeAllergies(allergies?: string | null): string | null {
  const normalized = (allergies ?? "").trim();
  if (NO_ALLERGY_VALUES.has(normalized.toLowerCase())) {
    return null;
  }
  return normalized;
}

export function AllergyConflictBanner({
  allergies,
  contextLabel = "Review before prescribing or administering medications.",
  className,
}: AllergyConflictBannerProps) {
  const normalized = normalizeAllergies(allergies);
  if (!normalized) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 rounded-xl border border-status-danger/30 bg-status-danger-subtle px-4 py-3 text-status-danger-foreground",
        className
      )}
    >
      <WarningCircle
        weight="fill"
        className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
        aria-hidden="true"
      />
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-bold uppercase tracking-wide">
          Allergy Alert
        </p>
        <p className="text-sm font-medium break-words">{normalized}</p>
        {contextLabel ? (
          <p className="text-xs opacity-90">{contextLabel}</p>
        ) : null}
      </div>
    </div>
  );
}
