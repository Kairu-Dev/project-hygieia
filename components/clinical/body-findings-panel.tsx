"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Cube, Plus } from "@phosphor-icons/react";
import { toast } from "sonner";
import { addBodyFinding, resolveBodyFinding } from "@/app/actions/medical";
import { BentoPanel, EmptyState, StatusBadge } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { BodyFindingItem } from "@/utils/services/medical";

const SEVERITY_VARIANT: Record<string, "neutral" | "info" | "warning" | "danger"> = {
  LOW: "info",
  MODERATE: "warning",
  HIGH: "danger",
  CRITICAL: "danger",
};

export interface BodyFindingsPanelProps {
  patientId: string;
  findings: BodyFindingItem[];
  canEdit: boolean;
}

export function BodyFindingsPanel({
  patientId,
  findings,
  canEdit,
}: BodyFindingsPanelProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [label, setLabel] = React.useState("");
  const [bodyRegion, setBodyRegion] = React.useState("CHEST");
  const [severity, setSeverity] = React.useState<"LOW" | "MODERATE" | "HIGH" | "CRITICAL">("MODERATE");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [resolvingId, setResolvingId] = React.useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await addBodyFinding({
        patient_id: patientId,
        label,
        body_region: bodyRegion,
        severity,
        notes: notes || undefined,
      });
      if (res.success) {
        toast.success(res.msg);
        setOpen(false);
        setLabel("");
        setNotes("");
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (id: string) => {
    setResolvingId(id);
    try {
      const res = await resolveBodyFinding(id);
      if (res.success) {
        toast.success(res.msg);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <BentoPanel
      title="Anatomical Findings"
      subtitle="Structured body-region findings mapped for clinical review"
      icon={<Cube className="h-4 w-4 text-status-info" />}
      actions={
        canEdit ? (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Finding
              </Button>
            </SheetTrigger>
            <SheetContent className="flex flex-col gap-4 sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Record Body Finding</SheetTitle>
                <SheetDescription>
                  Pin a structured finding to an anatomical region on the
                  patient&apos;s chart.
                </SheetDescription>
              </SheetHeader>
              <form onSubmit={handleAdd} className="flex flex-1 flex-col gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bf-label">Finding Label</Label>
                  <Input
                    id="bf-label"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g., Left knee mild effusion"
                    required
                    minLength={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bf-region">Body Region</Label>
                  <Select value={bodyRegion} onValueChange={setBodyRegion}>
                    <SelectTrigger id="bf-region">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HEAD_NECK">Head &amp; Neck</SelectItem>
                      <SelectItem value="CHEST">Chest / Thorax</SelectItem>
                      <SelectItem value="ABDOMEN">Abdomen</SelectItem>
                      <SelectItem value="BACK_SPINE">Back / Spine</SelectItem>
                      <SelectItem value="LEFT_ARM">Left Arm</SelectItem>
                      <SelectItem value="RIGHT_ARM">Right Arm</SelectItem>
                      <SelectItem value="LEFT_LEG">Left Leg / Knee</SelectItem>
                      <SelectItem value="RIGHT_LEG">Right Leg / Knee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bf-severity">Severity</Label>
                  <Select
                    value={severity}
                    onValueChange={(v) =>
                      setSeverity(v as "LOW" | "MODERATE" | "HIGH" | "CRITICAL")
                    }
                  >
                    <SelectTrigger id="bf-severity">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">LOW</SelectItem>
                      <SelectItem value="MODERATE">MODERATE</SelectItem>
                      <SelectItem value="HIGH">HIGH</SelectItem>
                      <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bf-notes">Clinical Notes</Label>
                  <Textarea
                    id="bf-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Location details, tenderness, or imaging correlation..."
                  />
                </div>
                <SheetFooter className="mt-auto">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Saving..." : "Save Finding"}
                  </Button>
                </SheetFooter>
              </form>
            </SheetContent>
          </Sheet>
        ) : undefined
      }
      bodyClassName="space-y-4"
    >
      <div
        data-anatomy-viewer-slot="phase-3c"
        className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-surface-subtle/50 px-4 py-3 text-xs text-muted-foreground"
      >
        <div className="flex items-center gap-2.5">
          <Cube className="h-4 w-4 text-status-info" aria-hidden="true" />
          <span>Interactive 3D Anatomy Viewer slot reserved for Phase 3C.</span>
        </div>
        <span className="font-clinical font-medium text-foreground">
          {findings.filter((f) => f.status !== "RESOLVED").length} active
        </span>
      </div>

      {findings.length > 0 ? (
        <div className="divide-y divide-border rounded-xl border border-border">
          {findings.map((finding) => (
            <div
              key={finding.id}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {finding.label}
                  </p>
                  <StatusBadge variant={SEVERITY_VARIANT[finding.severity] ?? "neutral"}>
                    {finding.severity}
                  </StatusBadge>
                  <StatusBadge
                    variant={finding.status === "RESOLVED" ? "success" : "info"}
                  >
                    {finding.status}
                  </StatusBadge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {finding.bodyRegion.replaceAll("_", " ")} · {finding.createdAt}
                  {finding.notes ? ` · ${finding.notes}` : ""}
                </p>
              </div>
              {canEdit && finding.status !== "RESOLVED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={resolvingId === finding.id}
                  onClick={() => handleResolve(finding.id)}
                >
                  <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Resolve
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No body findings recorded"
          description="Clinicians can record structured region-based findings here."
        />
      )}
    </BentoPanel>
  );
}
