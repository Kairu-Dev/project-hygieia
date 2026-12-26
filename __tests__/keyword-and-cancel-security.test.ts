import { beforeEach, describe, expect, it, vi } from "vitest";
import { PriorityLevel } from "@prisma/client";

const { mockAuth, mockDb, mockRevalidatePath, mockSendAppointmentEmail } =
  vi.hoisted(() => ({
    mockAuth: vi.fn(),
    mockRevalidatePath: vi.fn(),
    mockSendAppointmentEmail: vi.fn(),
    mockDb: {
      appointment: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      keywordGroup: {
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      keyword: {
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        createMany: vi.fn(),
      },
      advancedSettings: {
        findUnique: vi.fn(),
        create: vi.fn(),
        upsert: vi.fn(),
      },
    },
  }));

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

vi.mock("@/lib/email-service", () => ({
  sendAppointmentEmail: (...args: unknown[]) =>
    mockSendAppointmentEmail(...args),
}));

import { appointmentAction } from "@/app/actions/appointment";
import {
  createKeywordGroup,
  deleteKeywordGroup,
  getKeywordGroups,
  updateAdvancedSettings,
} from "@/lib/keyword-actions";

describe("appointmentAction patient self-cancellation and staff guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows a patient to cancel their own PENDING appointment", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockDb.appointment.findUnique.mockResolvedValue({
      patient_id: "pat_1",
      status: "PENDING",
    });
    mockDb.appointment.update.mockResolvedValue({
      id: 42,
      status: "CANCELLED",
      appointment_date: new Date("2027-01-10T00:00:00Z"),
      time: "09:00 AM",
      type: "General Consultation",
      reason: "Schedule conflict",
      patient: {
        email: "pat@example.com",
        first_name: "Ana",
        last_name: "Cruz",
      },
      doctor: { name: "Dr. Santos" },
    });

    const res = await appointmentAction(42, "CANCELLED", "Schedule conflict");
    expect(res.success).toBe(true);
    expect(mockDb.appointment.update).toHaveBeenCalledWith({
      where: { id: 42 },
      data: { status: "CANCELLED", reason: "Schedule conflict" },
      include: { patient: true, doctor: true },
    });
  });

  it("rejects a patient trying to approve their own appointment", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });

    const res = await appointmentAction(42, "SCHEDULED", "Self approve");
    expect(res.success).toBe(false);
    expect(mockDb.appointment.update).not.toHaveBeenCalled();
  });

  it("rejects a patient trying to cancel another patient's appointment (IDOR)", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockDb.appointment.findUnique.mockResolvedValue({
      patient_id: "pat_other",
      status: "PENDING",
    });

    const res = await appointmentAction(42, "CANCELLED", "IDOR attempt");
    expect(res.success).toBe(false);
    expect(mockDb.appointment.update).not.toHaveBeenCalled();
  });

  it("rejects a patient trying to cancel an already SCHEDULED appointment", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockDb.appointment.findUnique.mockResolvedValue({
      patient_id: "pat_1",
      status: "SCHEDULED",
    });

    const res = await appointmentAction(42, "CANCELLED", "Too late");
    expect(res.success).toBe(false);
    expect(mockDb.appointment.update).not.toHaveBeenCalled();
  });
});

describe("keyword-actions server RBAC guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated reads of keyword groups", async () => {
    mockAuth.mockResolvedValue({ userId: null, sessionClaims: {} });
    await expect(getKeywordGroups()).rejects.toThrow(/Unauthorized/i);
  });

  it("rejects patient and nurse mutations on keyword groups and advanced settings", async () => {
    for (const role of ["patient", "nurse", "lab_technician", "cashier"]) {
      mockAuth.mockResolvedValue({
        userId: `${role}_1`,
        sessionClaims: { metadata: { role } },
      });

      const createRes = await createKeywordGroup({
        name: "Test",
        department: "Cardiology",
        priority: PriorityLevel.URGENT,
        baseScore: 50,
      });
      const delRes = await deleteKeywordGroup("grp_1");
      const settingsRes = await updateAdvancedSettings({
        sensitivityLevel: 70,
        showPartialMatches: true,
        enableSymptomCombinations: true,
        urgentThreshold: 40,
        emergencyThreshold: 70,
      });

      expect(createRes.success).toBe(false);
      expect(delRes.success).toBe(false);
      expect(settingsRes.success).toBe(false);
    }

    expect(mockDb.keywordGroup.create).not.toHaveBeenCalled();
    expect(mockDb.keywordGroup.delete).not.toHaveBeenCalled();
    expect(mockDb.advancedSettings.upsert).not.toHaveBeenCalled();
  });

  it("allows admin to create keyword groups and revalidates /system-settings", async () => {
    mockAuth.mockResolvedValue({
      userId: "admin_1",
      sessionClaims: { metadata: { role: "admin" } },
    });
    mockDb.keywordGroup.create.mockResolvedValue({
      id: "grp_new",
      name: "[E2E] Cardiac Flags",
      keywords: [],
    });

    const res = await createKeywordGroup({
      name: "[E2E] Cardiac Flags",
      department: "Cardiology",
      priority: PriorityLevel.URGENT,
      baseScore: 60,
    });

    expect(res.success).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/system-settings");
  });
});
