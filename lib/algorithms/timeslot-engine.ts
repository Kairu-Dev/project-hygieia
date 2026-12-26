import {
  parseIsoDateToWeekday,
  type WorkingDaySchedule,
} from "./doctor-matching";

export interface GeneratedTimeSlot {
  label: string;
  value: string;
  isAvailable: boolean;
  appointmentCount: number;
}

interface BookedSlotLike {
  time: string;
  status?: string;
}

export interface GenerateDoctorTimeSlotsInput {
  workingDay?: WorkingDaySchedule | null;
  bookedTimes?: Array<string | BookedSlotLike>;
  slotIntervalMinutes?: number;
}

const ACTIVE_APPOINTMENT_STATUSES = new Set(["PENDING", "SCHEDULED"]);

export function parseTimeToMinutes(timeStr: string): number | null {
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  const amPmMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (amPmMatch) {
    let hours = Number(amPmMatch[1]);
    const minutes = Number(amPmMatch[2]);
    const period = amPmMatch[3].toUpperCase();
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  const twentyFourMatch = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (twentyFourMatch) {
    const hours = Number(twentyFourMatch[1]);
    const minutes = Number(twentyFourMatch[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  return null;
}

function formatMinutesToLabel(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const hour24 = Math.floor(clamped / 60);
  const minute = clamped % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function findWorkingDayForDate(
  workingDays: WorkingDaySchedule[] | undefined | null,
  dateInput?: string | Date | null
): WorkingDaySchedule | null {
  if (!workingDays || workingDays.length === 0) return null;
  const weekday = parseIsoDateToWeekday(dateInput);
  if (!weekday) return null;

  return (
    workingDays.find((wd) => wd.day.trim().toLowerCase() === weekday) ?? null
  );
}

export function generateDoctorTimeSlots({
  workingDay,
  bookedTimes = [],
  slotIntervalMinutes = 30,
}: GenerateDoctorTimeSlotsInput): GeneratedTimeSlot[] {
  if (!workingDay) return [];

  const startMinutes = parseTimeToMinutes(workingDay.start_time);
  const closeMinutes = parseTimeToMinutes(workingDay.close_time);
  if (
    startMinutes === null ||
    closeMinutes === null ||
    closeMinutes <= startMinutes ||
    slotIntervalMinutes <= 0
  ) {
    return [];
  }

  const bookedCountByMinute = new Map<number, number>();
  for (const entry of bookedTimes) {
    if (typeof entry === "string") {
      const mins = parseTimeToMinutes(entry);
      if (mins !== null) {
        bookedCountByMinute.set(mins, (bookedCountByMinute.get(mins) ?? 0) + 1);
      }
    } else if (
      !entry.status ||
      ACTIVE_APPOINTMENT_STATUSES.has(entry.status.toUpperCase())
    ) {
      const mins = parseTimeToMinutes(entry.time);
      if (mins !== null) {
        bookedCountByMinute.set(mins, (bookedCountByMinute.get(mins) ?? 0) + 1);
      }
    }
  }

  const slots: GeneratedTimeSlot[] = [];
  for (
    let current = startMinutes;
    current < closeMinutes;
    current += slotIntervalMinutes
  ) {
    const label = formatMinutesToLabel(current);
    const appointmentCount = bookedCountByMinute.get(current) ?? 0;
    slots.push({
      label,
      value: label,
      isAvailable: appointmentCount === 0,
      appointmentCount,
    });
  }

  return slots;
}
