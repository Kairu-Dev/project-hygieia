"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Heartbeat,
  WarningCircle,
  WarningOctagon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  addVitalSigns,
  appointmentAction,
  overrideAppointmentPriority,
} from "@/app/actions/appointment";
import { EmptyState, StatusBadge, UserCell } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VitalSignsSchema } from "@/lib/validation";

export interface NurseQueueItem {
  id: number;
  time: string;
  type: string;
  status: string;
  priority_level: "NORMAL" | "URGENT" | "EMERGENCY";
  priority_score: number;
  patient: {
    id: string;
    first_name: string;
    last_name: string;
    gender: string;
    allergies: string | null;
    img: string | null;
  };
  doctor: {
    id: string;
    name: string;
    specialization: string;
    department: string | null;
  };
  medical: Array<{
    id: number;
    vital_signs: Array<{
      id: number;
      systolic: number;
      diastolic: number;
      oxygen_saturation: number | null;
      body_temperature: number;
    }>;
  }>;
}

interface QuickVitalsForm {
  body_temperature: string;
  heartRate: string;
  systolic: string;
  diastolic: string;
  oxygen_saturation: string;
  respiratory_rate: string;
  weight: string;
  height: string;
}

const DEFAULT_VITALS: QuickVitalsForm = {
  body_temperature: "36.8",
  heartRate: "76",
  systolic: "120",
  diastolic: "80",
  oxygen_saturation: "98",
  respiratory_rate: "16",
  weight: "65",
  height: "168",
};

export function IntakeVitalsStation({ items }: { items: NurseQueueItem[] }) {
  const router = useRouter();
  const [expandedId, setExpandedId] = React.useState<number | null>(null);
  const [form, setForm] = React.useState<QuickVitalsForm>(DEFAULT_VITALS);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<number | null>(null);

  const handleCheckIn = async (item: NurseQueueItem) => {
    setBusyId(item.id);
    try {
      const res = await appointmentAction(
        item.id,
        "CHECKED_IN",
        "Patient checked in at Nurse Intake Station"
      );
      if (res.success) {
        toast.success(`${item.patient.first_name} checked in.`);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleEscalate = async (item: NurseQueueItem) => {
    setBusyId(item.id);
    try {
      const res = await overrideAppointmentPriority({
        id: item.id,
        priority_level: "EMERGENCY",
        override_reason: "Escalated at Nurse Intake Station",
      });
      if (res.success) {
        toast.warning(`${item.patient.first_name} escalated to EMERGENCY.`);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveVitals = async (
    e: React.FormEvent,
    item: NurseQueueItem
  ) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      patient_id: item.patient.id,
      medical_id: item.medical[0]?.id ? String(item.medical[0].id) : "",
      body_temperature: Number(form.body_temperature),
      heartRate: form.heartRate,
      systolic: Number(form.systolic),
      diastolic: Number(form.diastolic),
      oxygen_saturation: form.oxygen_saturation
        ? Number(form.oxygen_saturation)
        : undefined,
      respiratory_rate: form.respiratory_rate
        ? Number(form.respiratory_rate)
        : undefined,
      weight: Number(form.weight),
      height: Number(form.height),
    };

    const parsed = VitalSignsSchema.safeParse(payload);
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Check vital sign ranges."
      );
      return;
    }

    setBusyId(item.id);
    try {
      const res = await addVitalSigns(
        {
          ...parsed.data,
          respiratory_rate: parsed.data.respiratory_rate ?? 16,
          oxygen_saturation: parsed.data.oxygen_saturation ?? 98,
        } as never,
        String(item.id),
        item.doctor.id
      );
      if (res.success) {
        toast.success(`Vitals recorded for ${item.patient.first_name}.`);
        setExpandedId(null);
        setForm(DEFAULT_VITALS);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (!items.length) {
    return (
      <EmptyState
        title="Waiting room is clear"
        description="No patients currently pending check-in or intake vitals."
      />
    );
  }

  return (
    <div className="divide-y divide-border">
      {items.map((item) => {
        const latestVital = item.medical[0]?.vital_signs[0] ?? null;
        const isExpanded = expandedId === item.id;
        const hasAllergy = Boolean(
          item.patient.allergies &&
            !["none", "nka", "nkda", ""].includes(
              item.patient.allergies.trim().toLowerCase()
            )
        );

        return (
          <div key={item.id} className="space-y-3 px-5 py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <UserCell
                  name={`${item.patient.first_name} ${item.patient.last_name}`}
                  meta={`${item.time} · ${item.doctor.name} · ${item.type}`}
                  avatarUrl={item.patient.img}
                  scrubTone="patient"
                  size="sm"
                />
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
                <StatusBadge
                  variant={
                    item.status === "CHECKED_IN" ? "scrub-nurse" : "neutral"
                  }
                >
                  {item.status.replaceAll("_", " ")}
                </StatusBadge>
                {latestVital ? (
                  <StatusBadge variant="success">
                    Vitals: {latestVital.systolic}/{latestVital.diastolic}
                  </StatusBadge>
                ) : (
                  <StatusBadge variant="warning">Vitals Needed</StatusBadge>
                )}
                {hasAllergy ? (
                  <StatusBadge
                    variant="danger"
                    icon={<WarningCircle className="h-3.5 w-3.5" weight="fill" />}
                  >
                    Allergy
                  </StatusBadge>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {item.status !== "CHECKED_IN" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === item.id}
                    onClick={() => handleCheckIn(item)}
                  >
                    <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Check In
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant={isExpanded ? "secondary" : "default"}
                  onClick={() => {
                    setFormError(null);
                    setExpandedId(isExpanded ? null : item.id);
                  }}
                >
                  <Heartbeat className="h-3.5 w-3.5" aria-hidden="true" />
                  {isExpanded ? "Close Vitals" : "Quick Vitals"}
                </Button>
                {item.priority_level !== "EMERGENCY" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busyId === item.id}
                    onClick={() => handleEscalate(item)}
                  >
                    <WarningOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                    Escalate
                  </Button>
                ) : null}
              </div>
            </div>

            {isExpanded ? (
              <form
                onSubmit={(e) => handleSaveVitals(e, item)}
                className="space-y-3 rounded-xl border border-border bg-surface-subtle/60 p-4"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label htmlFor={`sys-${item.id}`} className="text-xs">
                      Systolic (mmHg)
                    </Label>
                    <Input
                      id={`sys-${item.id}`}
                      type="number"
                      value={form.systolic}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, systolic: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`dia-${item.id}`} className="text-xs">
                      Diastolic (mmHg)
                    </Label>
                    <Input
                      id={`dia-${item.id}`}
                      type="number"
                      value={form.diastolic}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, diastolic: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`hr-${item.id}`} className="text-xs">
                      Heart Rate (bpm)
                    </Label>
                    <Input
                      id={`hr-${item.id}`}
                      type="text"
                      value={form.heartRate}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, heartRate: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`spo2-${item.id}`} className="text-xs">
                      SpO2 (%)
                    </Label>
                    <Input
                      id={`spo2-${item.id}`}
                      type="number"
                      value={form.oxygen_saturation}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          oxygen_saturation: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`temp-${item.id}`} className="text-xs">
                      Temp (°C)
                    </Label>
                    <Input
                      id={`temp-${item.id}`}
                      type="number"
                      step="0.1"
                      value={form.body_temperature}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          body_temperature: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`rr-${item.id}`} className="text-xs">
                      Resp Rate (/min)
                    </Label>
                    <Input
                      id={`rr-${item.id}`}
                      type="number"
                      value={form.respiratory_rate}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          respiratory_rate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`wt-${item.id}`} className="text-xs">
                      Weight (kg)
                    </Label>
                    <Input
                      id={`wt-${item.id}`}
                      type="number"
                      step="0.1"
                      value={form.weight}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, weight: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`ht-${item.id}`} className="text-xs">
                      Height (cm)
                    </Label>
                    <Input
                      id={`ht-${item.id}`}
                      type="number"
                      step="0.1"
                      value={form.height}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, height: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>

                {formError ? (
                  <p role="alert" className="text-xs font-medium text-status-danger">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedId(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={busyId === item.id}>
                    {busyId === item.id ? "Saving..." : "Save Vitals"}
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
