import { describe, expect, it } from "vitest";
import {
  DoctorSchema,
  PatientFormSchema,
  StaffSchema,
  VitalSignsSchema,
} from "@/lib/validation";

describe("Zod v4 human-readable validation messages (BUG-07)", () => {
  it("never leaks raw Zod parser messages for missing enum or date fields on PatientFormSchema", () => {
    const result = PatientFormSchema.safeParse({
      first_name: "",
      last_name: "",
      date_of_birth: "not-a-date",
      gender: undefined,
      email: "bad-email",
      phone: "",
      address: "",
      marital_status: undefined,
      emergency_contact_name: "",
      emergency_contact_number: "",
      relation: undefined,
      privacy_consent: false,
      service_consent: false,
      medical_consent: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      for (const msg of messages) {
        expect(msg).not.toMatch(/Invalid input: expected/i);
        expect(msg).not.toMatch(/Invalid option: expected/i);
      }
      expect(messages).toContain("Gender is required");
      expect(messages).toContain("Marital status is required.");
      expect(messages).toContain("Relation with contact person is required");
      expect(messages).toContain("Invalid email address");
    }
  });

  it("returns friendly errors for DoctorSchema, StaffSchema, and VitalSignsSchema", () => {
    const docResult = DoctorSchema.safeParse({
      name: "A",
      phone: "123",
      email: "bad",
      address: "12",
      specialization: "",
      license_number: "",
      type: undefined,
      department: "",
    });
    expect(docResult.success).toBe(false);
    if (!docResult.success) {
      const messages = docResult.error.issues.map((i) => i.message);
      expect(messages).toContain("Type is required.");
      expect(messages).toContain("Invalid email address.");
    }

    const staffResult = StaffSchema.safeParse({
      name: "A",
      role: undefined,
      phone: "123",
      email: "bad",
      address: "12",
    });
    expect(staffResult.success).toBe(false);
    if (!staffResult.success) {
      expect(staffResult.error.issues.map((i) => i.message)).toContain(
        "Role is required."
      );
    }

    const vitalsResult = VitalSignsSchema.safeParse({
      patient_id: "p1",
      medical_id: "m1",
      body_temperature: "abc",
      heartRate: undefined,
      systolic: "abc",
      diastolic: "abc",
      weight: "abc",
      height: "abc",
    });
    expect(vitalsResult.success).toBe(false);
    if (!vitalsResult.success) {
      const messages = vitalsResult.error.issues.map((i) => i.message);
      for (const msg of messages) {
        expect(msg).not.toMatch(/Invalid input: expected/i);
      }
    }
  });
});
