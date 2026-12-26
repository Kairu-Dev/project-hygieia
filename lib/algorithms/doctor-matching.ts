export interface WorkingDaySchedule {
  day: string;
  start_time: string;
  close_time: string;
}

export interface SchedulableDoctor {
  id: string;
  name: string;
  department?: string | null;
  specialization?: string | null;
  working_days?: WorkingDaySchedule[];
}

export interface DoctorSelectionOptions {
  department?: string | null;
  date?: string | null;
  loadByDoctorId?: Record<string, number>;
}

export interface DoctorSelectionResult<T extends SchedulableDoctor> {
  doctor: T | null;
  matchedDepartment: boolean;
  availableCount: number;
  candidates: T[];
}

const WEEKDAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDateToLocalDate(
  dateInput?: string | null
): Date | undefined {
  if (!dateInput) return undefined;
  const isoMatch = ISO_DATE_RE.exec(dateInput.trim());
  if (!isoMatch) return undefined;

  const year = Number(isoMatch[1]);
  const month = Number(isoMatch[2]);
  const day = Number(isoMatch[3]);
  const localDate = new Date(year, month - 1, day);
  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return undefined;
  }
  return localDate;
}

export function parseIsoDateToWeekday(
  dateInput?: string | Date | null
): string | null {
  if (!dateInput) return null;

  if (dateInput instanceof Date) {
    if (Number.isNaN(dateInput.getTime())) return null;
    return WEEKDAY_NAMES[dateInput.getDay()] ?? null;
  }

  const trimmed = dateInput.trim();
  if (ISO_DATE_RE.test(trimmed)) {
    const localDate = parseIsoDateToLocalDate(trimmed);
    return localDate ? (WEEKDAY_NAMES[localDate.getDay()] ?? null) : null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return WEEKDAY_NAMES[parsed.getDay()] ?? null;
}

function isDoctorWorkingOnDate(
  doctor: SchedulableDoctor,
  dateInput?: string | Date | null
): boolean {
  const weekday = parseIsoDateToWeekday(dateInput);
  if (!weekday) return true;

  const workingDays = doctor.working_days ?? [];
  if (workingDays.length === 0) return false;

  return workingDays.some((wd) => wd.day.trim().toLowerCase() === weekday);
}

function matchesDepartment(
  doctor: SchedulableDoctor,
  department: string
): boolean {
  const target = department.trim().toLowerCase();
  if (!target) return false;

  const docDept = (doctor.department ?? "").trim().toLowerCase();
  const docSpec = (doctor.specialization ?? "").trim().toLowerCase();

  return (
    docDept === target ||
    docSpec === target ||
    (docDept.length > 0 && (docDept.includes(target) || target.includes(docDept))) ||
    (docSpec.length > 0 && (docSpec.includes(target) || target.includes(docSpec)))
  );
}

export function selectBestDoctor<T extends SchedulableDoctor>(
  doctors: T[],
  options: DoctorSelectionOptions = {}
): DoctorSelectionResult<T> {
  if (doctors.length === 0) {
    return {
      doctor: null,
      matchedDepartment: false,
      availableCount: 0,
      candidates: [],
    };
  }

  const available = options.date
    ? doctors.filter((doc) => isDoctorWorkingOnDate(doc, options.date))
    : [...doctors];

  if (available.length === 0) {
    return {
      doctor: null,
      matchedDepartment: false,
      availableCount: 0,
      candidates: [],
    };
  }

  const loadMap = options.loadByDoctorId ?? {};
  const sortByLoad = (list: T[]): T[] =>
    [...list].sort((a, b) => {
      const loadDiff = (loadMap[a.id] ?? 0) - (loadMap[b.id] ?? 0);
      if (loadDiff !== 0) return loadDiff;
      return a.id.localeCompare(b.id);
    });

  const targetDept = (options.department ?? "").trim();
  if (targetDept) {
    const deptMatches = available.filter((doc) =>
      matchesDepartment(doc, targetDept)
    );
    if (deptMatches.length > 0) {
      const ranked = sortByLoad(deptMatches);
      return {
        doctor: ranked[0],
        matchedDepartment: true,
        availableCount: available.length,
        candidates: ranked,
      };
    }
  }

  const ranked = sortByLoad(available);
  return {
    doctor: ranked[0],
    matchedDepartment: false,
    availableCount: available.length,
    candidates: ranked,
  };
}
