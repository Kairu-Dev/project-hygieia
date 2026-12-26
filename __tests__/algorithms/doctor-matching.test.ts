import { describe, expect, it } from "vitest";
import {
  parseIsoDateToWeekday,
  selectBestDoctor,
  type SchedulableDoctor,
} from "@/lib/algorithms/doctor-matching";

const DOCTORS: SchedulableDoctor[] = [
  {
    id: "doc-cardio-busy",
    name: "Dr. Ana Reyes",
    department: "Cardiology",
    specialization: "Cardiologist",
    working_days: [
      { day: "monday", start_time: "09:00", close_time: "17:00" },
      { day: "tuesday", start_time: "09:00", close_time: "17:00" },
    ],
  },
  {
    id: "doc-cardio-free",
    name: "Dr. Marco Cruz",
    department: "Cardiology",
    specialization: "Cardiologist",
    working_days: [
      { day: "monday", start_time: "09:00", close_time: "17:00" },
    ],
  },
  {
    id: "doc-gen-tue",
    name: "Dr. Liza Gomez",
    department: "General Medicine",
    specialization: "General Practitioner",
    working_days: [
      { day: "tuesday", start_time: "08:00", close_time: "16:00" },
      { day: "wednesday", start_time: "08:00", close_time: "16:00" },
    ],
  },
];

describe("doctor-matching (Phase 2A)", () => {
  it("parses YYYY-MM-DD dates to exact local weekdays without UTC drift", () => {
    expect(parseIsoDateToWeekday("2026-12-28")).toBe("monday");
    expect(parseIsoDateToWeekday("2026-12-29")).toBe("tuesday");
    expect(parseIsoDateToWeekday("2026-12-30")).toBe("wednesday");
    expect(parseIsoDateToWeekday("invalid-date")).toBeNull();
  });

  it("prioritizes the lower-load doctor within the matched department on the requested day", () => {
    const result = selectBestDoctor(DOCTORS, {
      department: "Cardiology",
      date: "2026-12-28", // Monday
      loadByDoctorId: {
        "doc-cardio-busy": 8,
        "doc-cardio-free": 2,
      },
    });

    expect(result.matchedDepartment).toBe(true);
    expect(result.doctor?.id).toBe("doc-cardio-free");
  });

  it("excludes doctors not scheduled on the requested day", () => {
    const result = selectBestDoctor(DOCTORS, {
      department: "Cardiology",
      date: "2026-12-29", // Tuesday: only doc-cardio-busy works in Cardiology
      loadByDoctorId: {
        "doc-cardio-busy": 10,
        "doc-cardio-free": 0,
      },
    });

    expect(result.matchedDepartment).toBe(true);
    expect(result.doctor?.id).toBe("doc-cardio-busy");
  });

  it("falls back gracefully to available doctors when no department specialist works that day", () => {
    const result = selectBestDoctor(DOCTORS, {
      department: "Cardiology",
      date: "2026-12-30", // Wednesday: only doc-gen-tue works
    });

    expect(result.matchedDepartment).toBe(false);
    expect(result.doctor?.id).toBe("doc-gen-tue");
  });

  it("returns null when no doctor works on the selected date", () => {
    const result = selectBestDoctor(DOCTORS, {
      department: "Cardiology",
      date: "2026-12-27", // Sunday
    });

    expect(result.doctor).toBeNull();
    expect(result.availableCount).toBe(0);
  });
});
