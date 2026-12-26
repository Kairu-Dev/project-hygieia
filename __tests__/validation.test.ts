import { describe, expect, it } from "vitest";
import {
  AppointmentSchema,
  DoctorSchema,
  PatientFormSchema,
  ReferralSchema,
  StaffSchema,
} from "@/lib/validation";

describe("validation schemas (Zod 4)", () => {
  it("validates a valid PatientFormSchema payload", () => {
    const result = PatientFormSchema.safeParse({
      first_name: "Maria",
      last_name: "Santos",
      date_of_birth: "1995-05-12",
      gender: "FEMALE",
      email: "maria@example.com",
      phone: "+639171234567",
      address: "123 Rizal Street, Manila",
      marital_status: "single",
      emergency_contact_name: "Juan Santos",
      emergency_contact_number: "09171234567",
      relation: "father",
      privacy_consent: true,
      service_consent: true,
      medical_consent: true,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.emergency_contact_number).toBe("+09171234567");
    }
  });

  it("rejects PatientFormSchema without required consents and valid email", () => {
    const result = PatientFormSchema.safeParse({
      first_name: "M",
      last_name: "S",
      date_of_birth: "1995-05-12",
      gender: "FEMALE",
      email: "not-an-email",
      phone: "123",
      address: "12",
      marital_status: "single",
      emergency_contact_name: "J",
      emergency_contact_number: "123",
      relation: "father",
      privacy_consent: false,
      service_consent: false,
      medical_consent: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Invalid email address");
      expect(messages).toContain(
        "You must consent to privacy in order to proceed."
      );
    }
  });

  it("validates AppointmentSchema and surfaces missing fields", () => {
    expect(
      AppointmentSchema.safeParse({
        doctor_id: "doc-1",
        type: "Checkup",
        appointment_date: "2027-01-10",
        time: "09:00",
      }).success
    ).toBe(true);

    const invalid = AppointmentSchema.safeParse({
      doctor_id: "",
      type: "",
      appointment_date: "",
      time: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates DoctorSchema and StaffSchema payloads", () => {
    expect(
      DoctorSchema.safeParse({
        name: "Dr. Ana Cruz",
        phone: "+639171234567",
        email: "ana@example.com",
        address: "456 Clinic Ave, Quezon City",
        specialization: "Cardiology",
        license_number: "PRC-12345",
        type: "FULL",
        department: "Cardiology",
        password: "",
      }).success
    ).toBe(true);

    expect(
      StaffSchema.safeParse({
        name: "Nurse Ben",
        role: "NURSE",
        phone: "+639171234568",
        email: "ben@example.com",
        address: "789 Care Rd, Makati",
        password: "",
      }).success
    ).toBe(true);
  });

  it("enforces internal or external doctor in ReferralSchema", () => {
    const missingDoctor = ReferralSchema.safeParse({
      referral_number: "REF-100",
      referring_doctor_id: "doc-1",
      referred_department: "Cardiology",
      referral_type: "INTERNAL",
      reason_for_referral: "Follow-up ECG",
    });

    expect(missingDoctor.success).toBe(false);
    if (!missingDoctor.success) {
      expect(missingDoctor.error.issues[0].message).toContain(
        "You must select an internal doctor or provide external doctor information"
      );
    }
  });
});
