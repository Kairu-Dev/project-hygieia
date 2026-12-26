import { describe, expect, it } from "vitest";
import {
  findWorkingDayForDate,
  generateDoctorTimeSlots,
} from "@/lib/algorithms/timeslot-engine";

describe("timeslot-engine (Phase 2A)", () => {
  it("generates ordered 30-minute slots within working hours and marks booked slots unavailable", () => {
    const slots = generateDoctorTimeSlots({
      workingDay: { day: "monday", start_time: "09:00", close_time: "11:00" },
      bookedTimes: [
        { time: "09:30 AM", status: "SCHEDULED" },
        { time: "10:00", status: "PENDING" },
        { time: "10:30 AM", status: "CANCELLED" },
      ],
    });

    expect(slots.map((s) => s.value)).toEqual([
      "9:00 AM",
      "9:30 AM",
      "10:00 AM",
      "10:30 AM",
    ]);
    expect(slots[0].isAvailable).toBe(true);
    expect(slots[1].isAvailable).toBe(false);
    expect(slots[2].isAvailable).toBe(false);
    expect(slots[3].isAvailable).toBe(true); // CANCELLED does not block
  });

  it("returns zero slots when workingDay is null (off-day)", () => {
    const workingDay = findWorkingDayForDate(
      [{ day: "monday", start_time: "09:00", close_time: "17:00" }],
      "2026-12-27" // Sunday
    );
    expect(workingDay).toBeNull();
    expect(generateDoctorTimeSlots({ workingDay })).toEqual([]);
  });
});
