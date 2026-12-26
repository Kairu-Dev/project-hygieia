"use client";

import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { parseTimeToMinutes } from "@/lib/algorithms/timeslot-engine";

interface TimeSlot {
  label: string;
  value: string;
  isAvailable: boolean;
  appointmentCount: number;
}

interface BookedAppointment {
  id: number;
  time: string;
  status: "PENDING" | "SCHEDULED" | "CANCELLED" | "COMPLETED";
  patient_name?: string;
  priority_level: "NORMAL" | "URGENT" | "EMERGENCY";
}

interface TimeSlotSelectorProps {
  selectedDoctorId: string;
  selectedDate: string;
  availableTimes: { label: string; value: string }[];
  selectedTime: string;
  onTimeSelect: (time: string) => void;
  disabled?: boolean;
  patientId?: string;
}

const ACTIVE_STATUSES = new Set(["PENDING", "SCHEDULED"]);

const TimeSlotSelector: React.FC<TimeSlotSelectorProps> = ({
  selectedDoctorId,
  selectedDate,
  availableTimes,
  selectedTime,
  onTimeSelect,
  disabled = false,
}) => {
  const requestKey =
    selectedDoctorId && selectedDate && availableTimes.length > 0
      ? `${selectedDoctorId}|${selectedDate}`
      : null;

  const [fetchState, setFetchState] = useState<{
    key: string | null;
    appointments: BookedAppointment[];
    warning: string | null;
  }>({
    key: null,
    appointments: [],
    warning: null,
  });

  useEffect(() => {
    if (!requestKey) return;

    const controller = new AbortController();

    const fetchBookedSlots = async () => {
      try {
        const response = await fetch("/api/appointments/booked", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            doctorId: selectedDoctorId,
            date: selectedDate,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch booked slots");
        }

        const data = await response.json();
        if (controller.signal.aborted) return;

        setFetchState({
          key: requestKey,
          appointments: Array.isArray(data.appointments)
            ? data.appointments
            : [],
          warning: null,
        });
      } catch {
        if (controller.signal.aborted) return;
        setFetchState({
          key: requestKey,
          appointments: [],
          warning:
            "Could not verify booked slots right now. Staff will confirm availability.",
        });
      }
    };

    fetchBookedSlots();
    return () => controller.abort();
  }, [requestKey, selectedDoctorId, selectedDate]);

  const loading = Boolean(requestKey && fetchState.key !== requestKey);
  const bookedAppointments = useMemo(
    () => (requestKey && fetchState.key === requestKey ? fetchState.appointments : []),
    [requestKey, fetchState]
  );
  const availabilityWarning =
    requestKey && fetchState.key === requestKey ? fetchState.warning : null;

  const timeSlots = useMemo<TimeSlot[]>(() => {
    if (!selectedDoctorId || !selectedDate || availableTimes.length === 0) {
      return [];
    }

    const activeBookedCounts = new Map<number, number>();
    const activeRawCounts = new Map<string, number>();

    for (const apt of bookedAppointments) {
      if (!ACTIVE_STATUSES.has(apt.status)) continue;
      const mins = parseTimeToMinutes(apt.time);
      if (mins !== null) {
        activeBookedCounts.set(mins, (activeBookedCounts.get(mins) ?? 0) + 1);
      }
      const key = apt.time.trim().toLowerCase();
      activeRawCounts.set(key, (activeRawCounts.get(key) ?? 0) + 1);
    }

    return availableTimes.map((time) => {
      const mins = parseTimeToMinutes(time.value);
      const count =
        (mins !== null ? activeBookedCounts.get(mins) : undefined) ??
        activeRawCounts.get(time.value.trim().toLowerCase()) ??
        0;
      return {
        label: time.label,
        value: time.value,
        isAvailable: count === 0,
        appointmentCount: count,
      };
    });
  }, [selectedDoctorId, selectedDate, availableTimes, bookedAppointments]);

  const handleSlotClick = (slot: TimeSlot) => {
    if (disabled || !slot.isAvailable) return;
    onTimeSelect(slot.value);
  };

  const getSlotStyling = (slot: TimeSlot) => {
    const isSelected = selectedTime === slot.value;

    if (!slot.isAvailable) {
      return {
        className:
          "relative cursor-not-allowed rounded-md border border-status-danger/30 bg-status-danger-subtle px-3 py-2.5 text-sm font-medium text-status-danger-foreground opacity-70",
        icon: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      };
    }

    if (isSelected) {
      return {
        className:
          "cursor-pointer rounded-md border border-primary bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
        icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
      };
    }

    return {
      className:
        "cursor-pointer rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      icon: (
        <Clock
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      ),
    };
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="text-sm">Checking slot availability...</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {availableTimes.map((_, index) => (
            <div
              key={index}
              className="h-10 animate-pulse rounded-md border border-border bg-muted"
            />
          ))}
        </div>
      </div>
    );
  }

  if (timeSlots.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-subtle p-6 text-center">
        <Clock
          className="mx-auto mb-2 h-6 w-6 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-sm text-muted-foreground">
          {!selectedDoctorId
            ? "Please select a doctor first"
            : !selectedDate
              ? "Please select a date first"
              : "No available time slots for this day"}
        </p>
      </div>
    );
  }

  const activeBooked = bookedAppointments.filter((apt) =>
    ACTIVE_STATUSES.has(apt.status)
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Select Time Slot
        </h3>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-status-danger"
              aria-hidden="true"
            />
            Booked
          </span>
        </div>
      </div>

      {availabilityWarning && (
        <p
          role="status"
          className="rounded-md border border-status-warning/30 bg-status-warning-subtle px-3 py-2 text-xs text-status-warning-foreground"
        >
          {availabilityWarning}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {timeSlots.map((slot) => {
          const styling = getSlotStyling(slot);
          return (
            <button
              key={slot.value}
              type="button"
              onClick={() => handleSlotClick(slot)}
              disabled={disabled || !slot.isAvailable}
              className={styling.className}
              title={
                !slot.isAvailable
                  ? "This time slot is already booked"
                  : `Select ${slot.label}`
              }
            >
              <span className="flex items-center justify-center gap-1.5 font-clinical">
                {styling.icon}
                <span>{slot.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {activeBooked.length > 0 && (
        <div className="rounded-md border border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <AlertCircle
              className="h-3.5 w-3.5 text-status-warning"
              aria-hidden="true"
            />
            {activeBooked.length} appointment(s) already scheduled for this day
          </p>
          <p className="mt-1 font-clinical">
            Booked: {activeBooked.map((apt) => apt.time).join(", ")}
          </p>
        </div>
      )}

      <div className="rounded-md border border-border bg-surface-subtle p-2.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Available slots:{" "}
          <strong className="font-clinical text-foreground">
            {timeSlots.filter((slot) => slot.isAvailable).length}
          </strong>{" "}
          of <span className="font-clinical">{timeSlots.length}</span>
        </span>
      </div>
    </div>
  );
};

export default TimeSlotSelector;
