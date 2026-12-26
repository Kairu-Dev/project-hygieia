import { describe, expect, it } from "vitest";
import {
  classifyBloodPressure,
  classifyHeartRate,
  classifySpO2,
  deriveBodySystemsSummary,
  normalizeLabIndicators,
  parseAllergyList,
  parseHeartRateRange,
  parsePrescriptionSchedule,
} from "@/lib/clinical-review";

describe("clinical-review pure helpers", () => {
  it("classifies Blood Pressure, Heart Rate, and SpO2 thresholds accurately", () => {
    expect(classifyBloodPressure(118, 76).severity).toBe("normal");
    expect(classifyBloodPressure(132, 84).severity).toBe("warning");
    expect(classifyBloodPressure(148, 94).severity).toBe("danger");
    expect(classifyBloodPressure(null, null).severity).toBe("unknown");

    expect(classifyHeartRate(72).severity).toBe("normal");
    expect(classifyHeartRate(112).severity).toBe("warning");
    expect(classifyHeartRate(128).severity).toBe("danger");
    expect(classifyHeartRate(45).severity).toBe("danger");

    expect(classifySpO2(98)).toEqual({ severity: "normal", label: "Healthy" });
    expect(classifySpO2(91)).toEqual({ severity: "warning", label: "Caution" });
    expect(classifySpO2(87)).toEqual({ severity: "danger", label: "Critical" });
    expect(classifySpO2(null).severity).toBe("unknown");
  });

  it("parses heart rate strings safely without NaN", () => {
    expect(parseHeartRateRange("72-84")).toEqual({ low: 72, high: 84, avg: 78 });
    expect(parseHeartRateRange("68")).toEqual({ low: 68, high: 68, avg: 68 });
    expect(parseHeartRateRange("invalid")).toBeNull();
    expect(parseHeartRateRange(null)).toBeNull();
  });

  it("derives 4 body-systems summary cards reflecting abnormal vitals and allergies", () => {
    const systems = deriveBodySystemsSummary({
      latestVital: {
        systolic: 148,
        diastolic: 94,
        heartRate: "110-116",
        oxygen_saturation: 91,
        respiratory_rate: 22,
        body_temperature: 37.8,
        weight: 82,
        height: 170,
      },
      allergies: "Penicillin, Peanuts",
      medicalConditions: "Hypertension, Type 2 Diabetes",
    });

    expect(systems).toHaveLength(4);
    expect(systems.find((s) => s.id === "cardiovascular")?.status).toBe("danger");
    expect(systems.find((s) => s.id === "respiratory")?.status).toBe("warning");
    expect(systems.find((s) => s.id === "allergies")?.status).toBe("warning");
    expect(systems.find((s) => s.id === "allergies")?.conditions).toEqual([
      "Penicillin",
      "Peanuts",
    ]);
  });

  it("normalizes lab tests into segmented indicators without crashing on free-text results", () => {
    const indicators = normalizeLabIndicators([
      {
        id: 1,
        name: "HbA1c",
        result: "7.4%",
        status: "ABNORMAL",
        test_date: new Date("2026-04-01T00:00:00Z"),
      },
      {
        id: 2,
        name: "CBC Panel",
        result: "Within normal limits",
        status: "COMPLETED",
        test_date: new Date("2026-04-02T00:00:00Z"),
      },
    ]);

    expect(indicators).toHaveLength(2);
    expect(indicators[0].severity).toBe("danger");
    expect(indicators[0].isOutOfRange).toBe(true);
    expect(indicators[1].severity).toBe("normal");
    expect(indicators[1].isOutOfRange).toBe(false);
  });

  it("parses multi-dose prescriptions into 24h Morning/Afternoon/Evening/Night slots with As Directed fallback", () => {
    const schedule = parsePrescriptionSchedule([
      "Metformin 500mg BID\nLisinopril 10mg once daily\nAmoxicillin 500mg TID",
      "Atorvastatin 20mg QHS; Ibuprofen 400mg PRN; Vitamin D drops",
    ]);

    expect(schedule).toHaveLength(6);

    const metformin = schedule.find((item) => item.medication.includes("Metformin"));
    expect(metformin?.slots).toEqual({
      morning: "full",
      afternoon: "none",
      evening: "full",
      night: "none",
    });
    expect(metformin?.asDirected).toBe(false);

    const lisinopril = schedule.find((item) => item.medication.includes("Lisinopril"));
    expect(lisinopril?.slots.morning).toBe("full");
    expect(lisinopril?.slots.evening).toBe("none");

    const amoxicillin = schedule.find((item) => item.medication.includes("Amoxicillin"));
    expect(amoxicillin?.slots).toEqual({
      morning: "full",
      afternoon: "full",
      evening: "full",
      night: "none",
    });

    const atorvastatin = schedule.find((item) => item.medication.includes("Atorvastatin"));
    expect(atorvastatin?.slots.night).toBe("full");

    const ibuprofen = schedule.find((item) => item.medication.includes("Ibuprofen"));
    expect(ibuprofen?.slots.morning).toBe("partial");

    const vitD = schedule.find((item) => item.medication.includes("Vitamin D"));
    expect(vitD?.asDirected).toBe(true);
  });

  it("parses allergy lists and ignores empty/none placeholders", () => {
    expect(parseAllergyList("Penicillin, Latex; Sulfa")).toEqual([
      "Penicillin",
      "Latex",
      "Sulfa",
    ]);
    expect(parseAllergyList("None")).toEqual([]);
    expect(parseAllergyList(null)).toEqual([]);
  });

  it("avoids false-positive lab flagging on substrings like Yellow or Follow-up", () => {
    const labs = normalizeLabIndicators([
      {
        id: 1,
        name: "Urinalysis",
        result: "Clear Yellow",
        status: "COMPLETED",
        test_date: new Date("2026-04-01T00:00:00Z"),
      },
      {
        id: 2,
        name: "Lipid Panel",
        result: "Follow-up ordered",
        status: "PENDING",
        test_date: new Date("2026-04-02T00:00:00Z"),
      },
    ]);
    expect(labs[0].severity).toBe("normal");
    expect(labs[1].severity).toBe("unknown");
    expect(labs[1].statusLabel).toBe("Pending");
  });
});
