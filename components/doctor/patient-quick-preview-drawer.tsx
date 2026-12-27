"use client";

import Link from "next/link";
import { ArrowSquareOut, Heartbeat, Stethoscope } from "@phosphor-icons/react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AllergyConflictBanner } from "@/components/clinical/allergy-conflict-banner";
import { KeyValueGrid, StatusBadge } from "@/components/primitives";
import { calculateAge } from "@/utils";

export interface ShiftQueueItem {
  id: number;
  appointment_date: Date | string;
  time: string;
  type: string;
  status: string;
  note: string | null;
  priority_level: "NORMAL" | "URGENT" | "EMERGENCY";
  priority_score: number;
  priority_override: boolean;
  override_reason: string | null;
  checked_in_at: Date | string | null;
  patient: {
    id: string;
    first_name: string;
    last_name: string;
    gender: string;
    date_of_birth: Date | string;
    blood_group: string | null;
    allergies: string | null;
    medical_conditions: string | null;
    phone: string;
    img: string | null;
    colorCode: string | null;
  };
  priorityAssessment: {
    condition: string;
    priority_score: number;
    priority_level: "NORMAL" | "URGENT" | "EMERGENCY";
    notes: string | null;
    manual_override: boolean;
  } | null;
  medical: Array<{
    id: number;
    vital_signs: Array<{
      systolic: number;
      diastolic: number;
      heartRate: string;
      oxygen_saturation: number | null;
      body_temperature: number;
      created_at: Date | string;
    }>;
  }>;
}

export interface PatientQuickPreviewDrawerProps {
  item: ShiftQueueItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PatientQuickPreviewDrawer({
  item,
  open,
  onOpenChange,
}: PatientQuickPreviewDrawerProps) {
  if (!item) return null;

  const fullName = `${item.patient.first_name} ${item.patient.last_name}`;
  const age = calculateAge(new Date(item.patient.date_of_birth));
  const latestVital = item.medical[0]?.vital_signs[0] ?? null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-5 overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="font-display text-lg font-bold">
              {fullName}
            </SheetTitle>
            <StatusBadge
              variant={
                item.priority_level === "EMERGENCY"
                  ? "danger"
                  : item.priority_level === "URGENT"
                    ? "warning"
                    : "info"
              }
              dot
            >
              {item.priority_level}
            </StatusBadge>
          </div>
          <SheetDescription>
            90-second pre-consult clinical summary · {age} ·{" "}
            {item.patient.gender} · {item.type}
          </SheetDescription>
        </SheetHeader>

        <AllergyConflictBanner allergies={item.patient.allergies} />

        <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Stethoscope className="h-4 w-4 text-scrub-doctor" aria-hidden="true" />
            Triage Rationale
          </div>
          <p className="text-sm font-medium text-foreground">
            {item.priorityAssessment?.condition ?? item.note ?? "Standard clinic visit"}
          </p>
          <p className="text-xs text-muted-foreground">
            Priority score:{" "}
            <span className="font-clinical font-semibold text-foreground">
              {item.priority_score}
            </span>
            {item.priority_override && item.override_reason
              ? ` · Override: ${item.override_reason}`
              : ""}
          </p>
        </div>

        <KeyValueGrid
          columns={2}
          items={[
            { label: "Blood Group", value: item.patient.blood_group || "Not recorded" },
            { label: "Contact", value: item.patient.phone || "—" },
            { label: "Scheduled Slot", value: item.time },
            { label: "Visit Status", value: item.status.replaceAll("_", " ") },
          ]}
        />

        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Heartbeat className="h-4 w-4 text-status-danger" aria-hidden="true" />
            Latest Intake Vitals
          </div>
          {latestVital ? (
            <KeyValueGrid
              columns={2}
              items={[
                {
                  label: "Blood Pressure",
                  value: `${latestVital.systolic}/${latestVital.diastolic} mmHg`,
                },
                { label: "Heart Rate", value: `${latestVital.heartRate} bpm` },
                {
                  label: "SpO2",
                  value:
                    latestVital.oxygen_saturation != null
                      ? `${latestVital.oxygen_saturation}%`
                      : "—",
                },
                {
                  label: "Temperature",
                  value: `${latestVital.body_temperature}°C`,
                },
              ]}
            />
          ) : (
            <p className="text-xs text-muted-foreground">
              No intake vitals recorded for this encounter yet.
            </p>
          )}
        </div>

        {item.patient.medical_conditions ? (
          <div className="space-y-1 rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Known Conditions
            </p>
            <p className="text-sm text-foreground">
              {item.patient.medical_conditions}
            </p>
          </div>
        ) : null}

        <SheetFooter className="mt-auto flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={`/patient/${item.patient.id}`}>
              Open Chart
              <ArrowSquareOut className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild className="w-full sm:w-auto">
            <Link href={`/record/appointments/${item.id}`}>
              Open Encounter
            </Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
