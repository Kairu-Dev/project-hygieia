import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireAuth,
  mockRequireRole,
  mockAppointmentUpdate,
  mockBodyFindingCreate,
  mockBodyFindingUpdate,
  mockPrescriptionCreate,
  mockMedicalRecordFindUnique,
  mockLabTestCreate,
  mockLogServerError,
} = vi.hoisted(() => ({
  mockRequireAuth: vi.fn(),
  mockRequireRole: vi.fn(),
  mockAppointmentUpdate: vi.fn(),
  mockBodyFindingCreate: vi.fn(),
  mockBodyFindingUpdate: vi.fn(),
  mockPrescriptionCreate: vi.fn(),
  mockMedicalRecordFindUnique: vi.fn(),
  mockLabTestCreate: vi.fn(),
  mockLogServerError: vi.fn(() => ({ correlationId: "corr-3b" })),
}));

vi.mock("@/lib/auth-guard", () => ({
  requireAuth: mockRequireAuth,
  requireRole: mockRequireRole,
  requirePatientOwnershipOrRoles: vi.fn(),
  isAuthorizationError: (err: unknown) =>
    err instanceof Error && err.name === "AuthorizationError",
}));

vi.mock("@/lib/db", () => ({
  default: {
    appointment: {
      update: mockAppointmentUpdate,
      findUnique: vi.fn(),
    },
    bodyFinding: {
      create: mockBodyFindingCreate,
      update: mockBodyFindingUpdate,
    },
    prescription: {
      create: mockPrescriptionCreate,
    },
    medicalRecords: {
      findUnique: mockMedicalRecordFindUnique,
    },
    labTest: {
      create: mockLabTestCreate,
    },
  },
}));

vi.mock("@/lib/email-service", () => ({
  sendAppointmentEmail: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("@/lib/logger", () => ({
  logServerError: mockLogServerError,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  appointmentAction,
  overrideAppointmentPriority,
} from "@/app/actions/appointment";
import {
  addBodyFinding,
  addPrescription,
  orderLabTest,
  resolveBodyFinding,
} from "@/app/actions/medical";

describe("phase-3b clinical server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("stamps checked_in_at on CHECKED_IN and blocks non-clinician roles", async () => {
    mockRequireAuth.mockResolvedValueOnce({ userId: "pat-1", role: "patient" });
    const denied = await appointmentAction(1, "CHECKED_IN", "Arrived");
    expect(denied.success).toBe(false);
    expect(denied.msg).toBe("Forbidden");

    mockRequireAuth.mockResolvedValueOnce({ userId: "nurse-1", role: "nurse" });
    mockAppointmentUpdate.mockResolvedValueOnce({
      id: 1,
      status: "CHECKED_IN",
      appointment_date: new Date(),
      time: "09:00",
      type: "Checkup",
      patient: { email: "a@b.com", first_name: "Ana", last_name: "Cruz" },
      doctor: { name: "Dr. Reyes" },
    });
    const ok = await appointmentAction(1, "CHECKED_IN", "Patient checked in");
    expect(ok.success).toBe(true);
    expect(mockAppointmentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({
          status: "CHECKED_IN",
          checked_in_at: expect.any(Date),
        }),
      })
    );
  });

  it("overrides appointment priority with validated reason", async () => {
    mockRequireRole.mockResolvedValue({ userId: "doc-1", role: "doctor" });
    mockAppointmentUpdate.mockResolvedValueOnce({
      id: 7,
      priority_level: "EMERGENCY",
      priority_override: true,
      override_reason: "Acute dyspnea on arrival",
    });

    const bad = await overrideAppointmentPriority({
      id: 7,
      priority_level: "EMERGENCY",
      override_reason: "no",
    });
    expect(bad.success).toBe(false);

    const good = await overrideAppointmentPriority({
      id: 7,
      priority_level: "EMERGENCY",
      override_reason: "Acute dyspnea on arrival",
    });
    expect(good.success).toBe(true);
  });

  it("records and resolves body findings with author attribution", async () => {
    mockRequireRole.mockResolvedValue({ userId: "doc-2", role: "doctor" });
    mockBodyFindingCreate.mockResolvedValueOnce({ id: "bf-1" });
    mockBodyFindingUpdate.mockResolvedValueOnce({
      id: "bf-1",
      patient_id: "pat-9",
      status: "RESOLVED",
    });

    const created = await addBodyFinding({
      patient_id: "pat-9",
      label: "Right wrist tenderness",
      body_region: "RIGHT_WRIST",
      severity: "HIGH",
    });
    expect(created.success).toBe(true);
    expect(mockBodyFindingCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        author_id: "doc-2",
        body_region: "RIGHT_WRIST",
      }),
    });

    const resolved = await resolveBodyFinding("bf-1");
    expect(resolved.success).toBe(true);
  });

  it("adds structured prescriptions and orders lab tests", async () => {
    mockRequireRole.mockResolvedValue({ userId: "doc-2", role: "doctor" });
    mockPrescriptionCreate.mockResolvedValueOnce({ id: 3 });
    mockMedicalRecordFindUnique.mockResolvedValueOnce({
      id: 12,
      patient_id: "pat-9",
      appointment_id: 4,
    });
    mockLabTestCreate.mockResolvedValueOnce({ id: 8 });

    const rx = await addPrescription({
      patient_id: "pat-9",
      doctor_id: "doc-2",
      medical_id: 12,
      drug_name: "Losartan",
      dosage: "50mg",
      morning: true,
    });
    expect(rx.success).toBe(true);

    const lab = await orderLabTest({
      record_id: 12,
      service_id: 2,
      urgency: "STAT",
      norm_min: 70,
      norm_max: 110,
    });
    expect(lab.success).toBe(true);
    expect(mockLabTestCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ordered_by_id: "doc-2",
        urgency: "STAT",
        specimen_status: "PENDING_COLLECTION",
      }),
    });
  });
});
