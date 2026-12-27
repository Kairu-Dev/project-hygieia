"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  Play,
  SlidersHorizontal,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { PriorityLevel } from "@prisma/client";
import {
  appointmentAction,
  overrideAppointmentPriority,
} from "@/app/actions/appointment";
import {
  EmptyState,
  StatusBadge,
  UserCell,
} from "@/components/primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  PatientQuickPreviewDrawer,
  type ShiftQueueItem,
} from "./patient-quick-preview-drawer";

const PRIORITY_VARIANT = {
  EMERGENCY: "danger",
  URGENT: "warning",
  NORMAL: "info",
} as const;

const STATUS_VARIANT: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  PENDING: "warning",
  SCHEDULED: "info",
  CHECKED_IN: "scrub-nurse" as "info",
  IN_CONSULTATION: "success",
};

export function ShiftCockpitQueue({ items }: { items: ShiftQueueItem[] }) {
  const router = useRouter();
  const [previewItem, setPreviewItem] = React.useState<ShiftQueueItem | null>(
    null
  );
  const [overrideTarget, setOverrideTarget] =
    React.useState<ShiftQueueItem | null>(null);
  const [overrideLevel, setOverrideLevel] =
    React.useState<PriorityLevel>("URGENT");
  const [overrideReason, setOverrideReason] = React.useState("");
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [isSubmittingOverride, setIsSubmittingOverride] = React.useState(false);

  const handleStartConsult = async (item: ShiftQueueItem) => {
    setBusyId(item.id);
    try {
      const res = await appointmentAction(
        item.id,
        "IN_CONSULTATION",
        "Consultation started from Doctor Shift Cockpit"
      );
      if (res.success) {
        toast.success(`Started consult for ${item.patient.first_name}.`);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  const openOverrideDialog = (item: ShiftQueueItem) => {
    setOverrideTarget(item);
    setOverrideLevel(item.priority_level);
    setOverrideReason(item.override_reason ?? "");
  };

  const handleSubmitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget) return;
    setIsSubmittingOverride(true);
    try {
      const res = await overrideAppointmentPriority({
        id: overrideTarget.id,
        priority_level: overrideLevel,
        override_reason: overrideReason,
      });
      if (res.success) {
        toast.success(res.msg);
        setOverrideTarget(null);
        setOverrideReason("");
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setIsSubmittingOverride(false);
    }
  };

  if (!items.length) {
    return (
      <EmptyState
        title="Queue is clear"
        description="No active waiting or scheduled patients assigned to your shift right now."
      />
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {items.map((item) => {
          const fullName = `${item.patient.first_name} ${item.patient.last_name}`;
          const hasAllergy = Boolean(
            item.patient.allergies &&
              !["none", "nka", "nkda", ""].includes(
                item.patient.allergies.trim().toLowerCase()
              )
          );
          const conditionLabel =
            item.priorityAssessment?.condition || item.note || item.type;

          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-subtle/50 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <UserCell
                    name={fullName}
                    meta={`${item.time} · ${item.type}`}
                    avatarUrl={item.patient.img}
                    scrubTone="patient"
                    size="sm"
                  />
                  <StatusBadge
                    variant={PRIORITY_VARIANT[item.priority_level]}
                    dot
                  >
                    {item.priority_level}
                  </StatusBadge>
                  <StatusBadge variant="neutral">
                    <span className="font-clinical">
                      Score {item.priority_score}
                    </span>
                  </StatusBadge>
                  <StatusBadge
                    variant={
                      item.status === "CHECKED_IN"
                        ? "scrub-nurse"
                        : (STATUS_VARIANT[item.status] ?? "neutral")
                    }
                  >
                    {item.status.replaceAll("_", " ")}
                  </StatusBadge>
                  {hasAllergy ? (
                    <StatusBadge
                      variant="danger"
                      icon={<WarningCircle className="h-3.5 w-3.5" weight="fill" />}
                    >
                      Allergy
                    </StatusBadge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-10 text-xs text-muted-foreground">
                  <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-foreground">
                    {conditionLabel}
                  </span>
                  {item.priority_override && item.override_reason ? (
                    <span className="italic">
                      Override: {item.override_reason}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 pl-10 lg:pl-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewItem(item)}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openOverrideDialog(item)}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Override Triage
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    busyId === item.id || item.status === "IN_CONSULTATION"
                  }
                  onClick={() => handleStartConsult(item)}
                >
                  <Play className="h-3.5 w-3.5" weight="fill" aria-hidden="true" />
                  {item.status === "IN_CONSULTATION"
                    ? "In Consult"
                    : "Start Consult"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <PatientQuickPreviewDrawer
        item={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      />

      <Dialog
        open={Boolean(overrideTarget)}
        onOpenChange={(open) => {
          if (!open) setOverrideTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Override Triage Priority</DialogTitle>
            <DialogDescription>
              Record a clinical justification before adjusting{" "}
              {overrideTarget
                ? `${overrideTarget.patient.first_name} ${overrideTarget.patient.last_name}`
                : "this patient"}
              &apos;s triage priority.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitOverride} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="override-level">New Priority Level</Label>
              <Select
                value={overrideLevel}
                onValueChange={(v) => setOverrideLevel(v as PriorityLevel)}
              >
                <SelectTrigger id="override-level">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMERGENCY">EMERGENCY</SelectItem>
                  <SelectItem value="URGENT">URGENT</SelectItem>
                  <SelectItem value="NORMAL">NORMAL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="override-reason">Clinical Override Reason</Label>
              <Textarea
                id="override-reason"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g., Acute dyspnea and SpO2 drop observed during intake..."
                required
                minLength={5}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOverrideTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmittingOverride}>
                {isSubmittingOverride ? "Saving..." : "Save Override"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
