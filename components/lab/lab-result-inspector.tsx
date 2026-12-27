"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  CheckCircle,
  Flask,
  WarningCircle,
  TestTube,
} from "@phosphor-icons/react";
import { updateLabSpecimenStatus, verifyLabResult } from "@/app/actions/lab";
import type { LabQueueItem, LabSpecimenStatus } from "@/utils/services/lab";
import { StatusBadge } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const SPECIMEN_STEPS: { value: LabSpecimenStatus; label: string }[] = [
  { value: "PENDING_COLLECTION", label: "Pending" },
  { value: "COLLECTED", label: "Collected" },
  { value: "PROCESSING", label: "Processing" },
];

export interface LabResultInspectorProps {
  item: LabQueueItem;
  onUpdated: (updated: Partial<LabQueueItem> & { id: number }) => void;
}

function getUrgencyBadgeVariant(urgency: string) {
  if (urgency === "STAT") return "danger" as const;
  if (urgency === "URGENT") return "warning" as const;
  return "neutral" as const;
}

export function LabResultInspector({ item, onUpdated }: LabResultInspectorProps) {
  const [result, setResult] = useState(item.result ?? "");
  const [unit, setUnit] = useState(item.unit ?? "");
  const [normMin, setNormMin] = useState(item.norm_min?.toString() ?? "");
  const [normMax, setNormMax] = useState(item.norm_max?.toString() ?? "");
  const [isFlagged, setIsFlagged] = useState(item.is_flagged);
  const [notes, setNotes] = useState(item.notes ?? "");
  const [isPending, startTransition] = useTransition();

  const numericValue = Number(result.trim());
  const parsedMin = normMin.trim() !== "" ? Number(normMin) : undefined;
  const parsedMax = normMax.trim() !== "" ? Number(normMax) : undefined;
  const isNumericValid = result.trim() !== "" && Number.isFinite(numericValue);
  const isAutoOutOfRange =
    isNumericValid &&
    ((parsedMin !== undefined && Number.isFinite(parsedMin) && numericValue < parsedMin) ||
      (parsedMax !== undefined && Number.isFinite(parsedMax) && numericValue > parsedMax));

  const gaugePercent =
    isNumericValid &&
    parsedMin !== undefined &&
    parsedMax !== undefined &&
    Number.isFinite(parsedMin) &&
    Number.isFinite(parsedMax) &&
    parsedMax > parsedMin
      ? Math.max(0, Math.min(100, ((numericValue - parsedMin) / (parsedMax - parsedMin)) * 100))
      : null;

  const handleSpecimenChange = (specimenStatus: LabSpecimenStatus) => {
    startTransition(async () => {
      const res = await updateLabSpecimenStatus({
        labTestId: item.id,
        specimenStatus,
      });
      if (!res.success) {
        toast.error(res.error ?? "Failed to update specimen status");
        return;
      }
      toast.success(`Specimen marked ${specimenStatus.replaceAll("_", " ").toLowerCase()}`);
      onUpdated({
        id: item.id,
        specimen_status: specimenStatus,
        status: specimenStatus === "PENDING_COLLECTION" ? "PENDING" : "IN_PROGRESS",
      });
    });
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!result.trim()) {
      toast.error("Enter a diagnostic result before verifying");
      return;
    }

    startTransition(async () => {
      const res = await verifyLabResult({
        labTestId: item.id,
        result: result.trim(),
        unit: unit.trim() || undefined,
        normMin: normMin.trim() || undefined,
        normMax: normMax.trim() || undefined,
        isFlagged: isFlagged || isAutoOutOfRange,
        notes: notes.trim() || undefined,
      });

      if (!res.success) {
        toast.error(res.error ?? "Failed to verify result");
        return;
      }

      toast.success(res.message ?? "Result verified");
      onUpdated({
        id: item.id,
        result: result.trim(),
        unit: unit.trim() || null,
        norm_min: parsedMin !== undefined && Number.isFinite(parsedMin) ? parsedMin : null,
        norm_max: parsedMax !== undefined && Number.isFinite(parsedMax) ? parsedMax : null,
        notes: notes.trim() || null,
        is_flagged: Boolean(res.data?.is_flagged ?? (isFlagged || isAutoOutOfRange)),
        status: "COMPLETED",
        specimen_status: "VERIFIED",
        verified_at: new Date().toISOString(),
      });
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">{item.service_name}</h3>
            <StatusBadge variant={getUrgencyBadgeVariant(item.urgency)} dot>
              {item.urgency}
            </StatusBadge>
            {(item.is_flagged || isAutoOutOfRange) && (
              <StatusBadge variant="danger" dot>
                Flagged
              </StatusBadge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {item.patient_name} · Order #{item.id} · Record #{item.record_id}
          </p>
        </div>
        <StatusBadge
          variant={item.specimen_status === "VERIFIED" ? "success" : "neutral"}
          dot
        >
          {item.specimen_status.replaceAll("_", " ")}
        </StatusBadge>
      </div>

      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">
          Specimen Workflow
        </Label>
        <div className="flex flex-wrap gap-2">
          {SPECIMEN_STEPS.map((step) => {
            const active = item.specimen_status === step.value;
            return (
              <Button
                key={step.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                disabled={isPending}
                onClick={() => handleSpecimenChange(step.value)}
                className="gap-1.5"
              >
                <TestTube className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{step.label}</span>
              </Button>
            );
          })}
          {item.specimen_status === "VERIFIED" && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Verified{item.verified_by_name ? ` by ${item.verified_by_name}` : ""}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lab-result">Result Value</Label>
            <Input
              id="lab-result"
              value={result}
              onChange={(e) => setResult(e.target.value)}
              placeholder="e.g. 13.8 or Negative"
              className="font-mono tabular-nums"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lab-unit">Unit</Label>
            <Input
              id="lab-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g. g/dL, mg/dL"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lab-norm-min">Normal Min</Label>
            <Input
              id="lab-norm-min"
              type="number"
              step="any"
              value={normMin}
              onChange={(e) => setNormMin(e.target.value)}
              placeholder="Lower bound"
              className="font-mono tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lab-norm-max">Normal Max</Label>
            <Input
              id="lab-norm-max"
              type="number"
              step="any"
              value={normMax}
              onChange={(e) => setNormMax(e.target.value)}
              placeholder="Upper bound"
              className="font-mono tabular-nums"
            />
          </div>
        </div>

        {gaugePercent !== null && (
          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-mono tabular-nums text-muted-foreground">
              <span>{parsedMin} {unit}</span>
              <span className={isAutoOutOfRange ? "font-semibold text-destructive" : "text-foreground"}>
                {result} {unit}
              </span>
              <span>{parsedMax} {unit}</span>
            </div>
            <div className="relative h-[3px] w-full rounded-full bg-border">
              <span
                className={
                  isAutoOutOfRange
                    ? "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-destructive"
                    : "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
                }
                style={{ left: `${gaugePercent}%` }}
                aria-hidden="true"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <div className="flex items-center gap-2">
            <WarningCircle
              className={
                isFlagged || isAutoOutOfRange
                  ? "h-4 w-4 text-destructive"
                  : "h-4 w-4 text-muted-foreground"
              }
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-foreground">Critical / Abnormal Flag</p>
              <p className="text-xs text-muted-foreground">
                {isAutoOutOfRange
                  ? "Auto-flagged: numeric value is outside reference bounds."
                  : "Highlight this result for physician review."}
              </p>
            </div>
          </div>
          <Switch
            checked={isFlagged || isAutoOutOfRange}
            disabled={isAutoOutOfRange}
            onCheckedChange={setIsFlagged}
            aria-label="Flag abnormal lab result"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lab-notes">MedTech Notes</Label>
          <Textarea
            id="lab-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Specimen observations, hemolysis notes, or clinical comments"
            rows={3}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="submit" disabled={isPending} className="gap-1.5">
            <Flask className="h-4 w-4" aria-hidden="true" />
            <span>{isPending ? "Verifying..." : "Verify & Release Result"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
