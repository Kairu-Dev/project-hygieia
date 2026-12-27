import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const schemaPath = path.resolve(process.cwd(), "prisma/schema.prisma");
const schema = fs.readFileSync(schemaPath, "utf8");

function getModelBlock(name: string): string {
  const match = schema.match(new RegExp(`model\\s+${name}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!match) {
    throw new Error(`Model ${name} not found in prisma/schema.prisma`);
  }
  return match[1];
}

describe("prisma/schema.prisma cleanup and indexing", () => {
  it("strips the commented-out legacy schema block", () => {
    expect(schema).not.toContain("old schema");
    expect(schema).not.toContain("/*");
  });

  it("removes redundant referral_number index and adds status/urgency index", () => {
    const referral = getModelBlock("Referral");
    expect(referral).not.toContain("@@index([referral_number])");
    expect(referral).toContain("@@index([status, urgency])");
  });

  it("allows multiple LabTest records to reference the same Service", () => {
    const labTest = getModelBlock("LabTest");
    expect(labTest).toMatch(/service_id\s+Int\b(?!\s*@unique)/);
    expect(labTest).toContain("@@index([record_id])");
    expect(labTest).toContain("@@index([service_id])");

    const services = getModelBlock("Services");
    expect(services).toMatch(/labtest\s+LabTest\[\]/);
  });

  it.each([
    ["Appointment", "@@index([status, appointment_date])"],
    ["Appointment", "@@index([doctor_id, appointment_date])"],
    ["Appointment", "@@index([patient_id, appointment_date])"],
    ["Appointment", "@@index([priority_level, appointment_date])"],
    ["Payment", "@@index([patient_id])"],
    ["Payment", "@@index([status, bill_date])"],
    ["PatientBills", "@@index([bill_id])"],
    ["PatientBills", "@@index([service_id])"],
    ["MedicalRecords", "@@index([patient_id])"],
    ["MedicalRecords", "@@index([appointment_id])"],
    ["MedicalRecords", "@@index([doctor_id])"],
    ["VitalSigns", "@@index([patient_id, created_at])"],
    ["VitalSigns", "@@index([medical_id])"],
    ["Diagnosis", "@@index([patient_id])"],
    ["Diagnosis", "@@index([medical_id])"],
    ["Diagnosis", "@@index([doctor_id])"],
    ["WorkingDays", "@@index([doctor_id])"],
    ["Rating", "@@index([staff_id])"],
    ["Rating", "@@index([patient_id])"],
    ["AuditLog", "@@index([user_id, created_at])"],
    ["AuditLog", "@@index([model, record_id])"],
    ["Keyword", "@@index([groupId, isActive])"],
    ["LabTest", "@@index([status, urgency])"],
    ["LabTest", "@@index([verified_by_id])"],
    ["PaymentTender", "@@index([payment_id])"],
    ["BodyFinding", "@@index([patient_id, status])"],
    ["BodyFinding", "@@index([diagnosis_id])"],
    ["Prescription", "@@index([patient_id, status])"],
    ["Prescription", "@@index([medical_id])"],
    ["Prescription", "@@index([doctor_id])"],
    ["Immunization", "@@index([patient_id, administered_at])"],
  ])("defines required index on %s: %s", (model, indexDecl) => {
    expect(getModelBlock(model)).toContain(indexDecl);
  });

  it("includes Phase 3A clinical enums, nullable fields, and statutory e-SOA fields", () => {
    expect(schema).toContain("CHECKED_IN");
    expect(schema).toContain("IN_CONSULTATION");
    expect(schema).toContain("NO_SHOW");
    expect(schema).toContain("GCASH");
    expect(schema).toContain("MAYA");
    expect(schema).toContain("BANK_TRANSFER");
    expect(getModelBlock("LabTest")).toMatch(/result\s+String\?/);
    expect(getModelBlock("Payment")).toMatch(/payment_date\s+DateTime\?/);
    expect(getModelBlock("Payment")).toContain("soa_number");
    expect(getModelBlock("Payment")).toContain("discount_type");
    expect(getModelBlock("Referral")).toContain("share_token");
    expect(getModelBlock("Referral")).toContain("patient_consent_at");
    expect(getModelBlock("Diagnosis")).toContain("icd10_code");
  });
});
