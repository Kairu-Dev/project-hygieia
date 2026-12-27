"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  Play,
  Prohibit,
  UserCheck,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AppointmentStatus } from "@prisma/client";
import { appointmentAction } from "@/app/actions/appointment";
import { StatusBadge } from "@/components/primitives";
import { Button } from "@/components/ui/button";

export interface EncounterHeaderProps {
  appointmentId: number;
  patientId: string;
  patientName: string;
  doctorName: string;
  appointmentType: string;
  time: string;
  status: AppointmentStatus;
  priorityLevel: string;
  role: string;
}

const STATUS_VARIANT: Record<string, "neutral" | "info" | "success" | "warning" | "danger" | "scrub-nurse"> = {
  PENDING: "warning",
  SCHEDULED: "info",
  CHECKED_IN: "scrub-nurse",
  IN_CONSULTATION: "info",
  COMPLETED: "success",
  CANCELLED: "danger",
  NO_SHOW: "danger",
};

export function EncounterHeader({
  appointmentId,
  patientId,
  patientName,
  doctorName,
  appointmentType,
  time,
  status,
  priorityLevel,
  role,
}: EncounterHeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const canCheckIn = ["admin", "doctor", "nurse"].includes(role);
  const canConsult = ["admin", "doctor"].includes(role);

  const transition = async (nextStatus: AppointmentStatus, note: string) => {
    setBusy(true);
    try {
      const res = await appointmentAction(appointmentId, nextStatus, note);
      if (res.success) {
        toast.success(res.msg);
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/record/appointments"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Appointments
          </Link>
          <span className="text-muted-foreground">/</span>
          <Link
            href={`/patient/${patientId}`}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open Patient Chart
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {patientName}
          </h1>
          <StatusBadge variant={STATUS_VARIANT[status] ?? "neutral"} dot>
            {status.replaceAll("_", " ")}
          </StatusBadge>
          <StatusBadge
            variant={
              priorityLevel === "EMERGENCY"
                ? "danger"
                : priorityLevel === "URGENT"
                  ? "warning"
                  : "info"
            }
          >
            {priorityLevel}
          </StatusBadge>
        </div>

        <p className="text-xs text-muted-foreground">
          Encounter #{appointmentId} · {appointmentType} · {doctorName} · {time}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {canCheckIn && (status === "PENDING" || status === "SCHEDULED") ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => transition("CHECKED_IN", "Patient checked in")}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            Check In
          </Button>
        ) : null}

        {canConsult &&
        (status === "PENDING" ||
          status === "SCHEDULED" ||
          status === "CHECKED_IN") ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() =>
              transition("IN_CONSULTATION", "Consultation started")
            }
          >
            <Play className="h-4 w-4" weight="fill" aria-hidden="true" />
            Start Consult
          </Button>
        ) : null}

        {canConsult && status === "IN_CONSULTATION" ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => transition("COMPLETED", "Consultation completed")}
          >
            <CheckCircle className="h-4 w-4" aria-hidden="true" />
            Complete Encounter
          </Button>
        ) : null}

        {canCheckIn &&
        (status === "PENDING" ||
          status === "SCHEDULED" ||
          status === "CHECKED_IN") ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => transition("NO_SHOW", "Patient marked as no-show")}
          >
            <Prohibit className="h-4 w-4" aria-hidden="true" />
            No Show
          </Button>
        ) : null}
      </div>
    </div>
  );
}
