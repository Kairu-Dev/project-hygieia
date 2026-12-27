import { describe, expect, it } from "vitest";
import {
  BodyFindingSchema,
  LabTestOrderSchema,
  PrescriptionSchema,
  TriageOverrideSchema,
  VitalSignsSchema,
} from "@/lib/validation";

describe("phase-3b clinical validation guardrails", () => {
  const validVitals = {
    patient_id: "pat-1",
    medical_id: "10",
    body_temperature: 36.8,
    heartRate: "78",
    systolic: 120,
    diastolic: 80,
    respiratory_rate: 16,
    oxygen_saturation: 98,
    weight: 68,
    height: 170,
  };

  it("accepts physiologically valid vital signs", () => {
    expect(VitalSignsSchema.safeParse(validVitals).success).toBe(true);
  });

  it("rejects inverted blood pressure (systolic <= diastolic)", () => {
    const res = VitalSignsSchema.safeParse({
      ...validVitals,
      systolic: 80,
      diastolic: 120,
    });
    expect(res.success).toBe(false);
  });

  it("rejects impossible SpO2, temperature, or respiratory rate values", () => {
    expect(
      VitalSignsSchema.safeParse({ ...validVitals, oxygen_saturation: 140 })
        .success
    ).toBe(false);
    expect(
      VitalSignsSchema.safeParse({ ...validVitals, body_temperature: 52 })
        .success
    ).toBe(false);
    expect(
      VitalSignsSchema.safeParse({ ...validVitals, respiratory_rate: 90 })
        .success
    ).toBe(false);
  });

  it("treats empty strings on optional numeric fields as undefined instead of 0", () => {
    const parsedVitals = VitalSignsSchema.safeParse({
      ...validVitals,
      respiratory_rate: "",
      oxygen_saturation: "",
    });
    expect(parsedVitals.success).toBe(true);
    if (parsedVitals.success) {
      expect(parsedVitals.data.respiratory_rate).toBeUndefined();
      expect(parsedVitals.data.oxygen_saturation).toBeUndefined();
    }

    const parsedLab = LabTestOrderSchema.safeParse({
      record_id: 5,
      service_id: 2,
      norm_min: "",
      norm_max: "",
    });
    expect(parsedLab.success).toBe(true);
  });

  it("validates triage priority override reason", () => {
    expect(
      TriageOverrideSchema.safeParse({
        id: 12,
        priority_level: "EMERGENCY",
        override_reason: "Chest pain radiating to left arm",
      }).success
    ).toBe(true);
    expect(
      TriageOverrideSchema.safeParse({
        id: 12,
        priority_level: "URGENT",
        override_reason: "ok",
      }).success
    ).toBe(false);
  });

  it("validates structured BodyFinding, Prescription, and LabTest orders", () => {
    expect(
      BodyFindingSchema.safeParse({
        patient_id: "pat-1",
        label: "Left knee effusion",
        body_region: "LEFT_KNEE",
        severity: "MODERATE",
      }).success
    ).toBe(true);

    expect(
      PrescriptionSchema.safeParse({
        patient_id: "pat-1",
        doctor_id: "doc-1",
        medical_id: 5,
        drug_name: "Amoxicillin",
        dosage: "500mg",
        morning: true,
        evening: true,
        duration_days: 7,
      }).success
    ).toBe(true);

    expect(
      LabTestOrderSchema.safeParse({
        record_id: 5,
        service_id: 2,
        urgency: "STAT",
        norm_min: 12,
        norm_max: 16,
      }).success
    ).toBe(true);

    expect(
      LabTestOrderSchema.safeParse({
        record_id: 5,
        service_id: 2,
        norm_min: 20,
        norm_max: 10,
      }).success
    ).toBe(false);
  });
});
