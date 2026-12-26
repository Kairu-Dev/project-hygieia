import { describe, expect, it } from "vitest";
import { formatDoctorName } from "@/lib/format-doctor";

describe("formatDoctorName (BUG-11)", () => {
  it("prepends Dr. once for plain names", () => {
    expect(formatDoctorName("Maria Santos")).toBe("Dr. Maria Santos");
  });

  it("deduplicates existing Dr. or Dr. Dr. prefixes", () => {
    expect(formatDoctorName("Dr. Maria Santos")).toBe("Dr. Maria Santos");
    expect(formatDoctorName("Dr. Dr. Maria Santos")).toBe("Dr. Maria Santos");
    expect(formatDoctorName("dr  juan dela cruz")).toBe("Dr. juan dela cruz");
  });

  it("handles empty or nullish values safely", () => {
    expect(formatDoctorName("")).toBe("");
    expect(formatDoctorName("   ")).toBe("");
    expect(formatDoctorName(null)).toBe("");
    expect(formatDoctorName(undefined)).toBe("");
  });
});
