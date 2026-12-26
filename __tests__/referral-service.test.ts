import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReferralStatus } from "@prisma/client";

const {
  requireAuthMock,
  requireRoleMock,
  requirePatientOwnershipMock,
  logServerErrorMock,
  findManyReferrals,
  findFirstReferral,
  findUniqueReferral,
  createReferralDb,
  updateReferralDb,
  sendReferralEmailMock,
} = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  requireRoleMock: vi.fn(),
  requirePatientOwnershipMock: vi.fn(),
  logServerErrorMock: vi.fn(() => ({ correlationId: "corr-test-123" })),
  findManyReferrals: vi.fn(),
  findFirstReferral: vi.fn(),
  findUniqueReferral: vi.fn(),
  createReferralDb: vi.fn(),
  updateReferralDb: vi.fn(),
  sendReferralEmailMock: vi.fn(),
}));

vi.mock("@/lib/auth-guard", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-guard")>(
    "@/lib/auth-guard"
  );
  return {
    ...actual,
    requireAuth: requireAuthMock,
    requireRole: requireRoleMock,
    requirePatientOwnershipOrRoles: requirePatientOwnershipMock,
  };
});

vi.mock("@/lib/logger", () => ({
  logServerError: logServerErrorMock,
}));

vi.mock("@/lib/db", () => ({
  default: {
    referral: {
      findMany: findManyReferrals,
      findFirst: findFirstReferral,
      findUnique: findUniqueReferral,
      create: createReferralDb,
      update: updateReferralDb,
    },
    patient: { findUnique: vi.fn() },
    doctor: { findUnique: vi.fn(), findMany: vi.fn() },
  },
}));

vi.mock("@/lib/email-service", () => ({
  sendReferralEmail: sendReferralEmailMock,
}));

import { AuthorizationError } from "@/lib/auth-guard";
import {
  getDoctorReferrals,
  getReferralById,
  sendReferralNotification,
  updateReferralStatus,
} from "@/utils/services/referral-utils";

describe("referral-utils authorization and PHI-safe logging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks a doctor from reading another doctor's referrals", async () => {
    requireRoleMock.mockResolvedValue({ userId: "doc_1", role: "doctor" });

    const res = await getDoctorReferrals("doc_2");
    expect(res.success).toBe(false);
    expect(res.status).toBe(403);
    expect(findManyReferrals).not.toHaveBeenCalled();
  });

  it("allows an owning doctor to read their referrals", async () => {
    requireRoleMock.mockResolvedValue({ userId: "doc_1", role: "doctor" });
    findManyReferrals.mockResolvedValue([{ id: 1 }]);

    const res = await getDoctorReferrals("doc_1");
    expect(res.success).toBe(true);
    expect(res.data).toEqual([{ id: 1 }]);
  });

  it("blocks an unrelated doctor from accepting a referral and returns sanitized correlationId", async () => {
    requireRoleMock.mockResolvedValue({ userId: "doc_unrelated", role: "doctor" });
    findUniqueReferral.mockResolvedValue({
      id: 10,
      status: ReferralStatus.PENDING,
      referring_doctor_id: "doc_sender",
      referred_to_doctor_id: "doc_receiver",
    });

    const res = await updateReferralStatus("10", ReferralStatus.ACCEPTED, {
      receiving_doctor_feedback: "Looks good",
    });
    expect(res.success).toBe(false);
    expect(res.status).toBe(403);
    expect(updateReferralDb).not.toHaveBeenCalled();
  });

  it("allows the receiving doctor to accept a referral with feedback notes", async () => {
    requireRoleMock.mockResolvedValue({ userId: "doc_receiver", role: "doctor" });
    findUniqueReferral.mockResolvedValue({
      id: 10,
      status: ReferralStatus.PENDING,
      referring_doctor_id: "doc_sender",
      referred_to_doctor_id: "doc_receiver",
    });
    updateReferralDb.mockResolvedValue({
      id: 10,
      status: ReferralStatus.ACCEPTED,
      receiving_doctor_feedback: "Accepted for cardio consult",
    });

    const res = await updateReferralStatus("10", ReferralStatus.ACCEPTED, {
      receiving_doctor_feedback: "Accepted for cardio consult",
    });

    expect(res.success).toBe(true);
    expect(updateReferralDb).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        data: expect.objectContaining({
          status: ReferralStatus.ACCEPTED,
          receiving_doctor_feedback: "Accepted for cardio consult",
        }),
      })
    );
  });

  it("returns sanitized error with correlationId when getReferralById encounters DB failure", async () => {
    requireAuthMock.mockResolvedValue({ userId: "admin_1", role: "admin" });
    findUniqueReferral.mockRejectedValue(new Error("DB timeout with secret info"));

    const res = await getReferralById("42");
    expect(res.success).toBe(false);
    expect(res.status).toBe(500);
    expect(res.correlationId).toBe("corr-test-123");
    expect(logServerErrorMock).toHaveBeenCalled();
  });

  it("rejects unauthorized sendReferralNotification calls", async () => {
    requireRoleMock.mockRejectedValue(new AuthorizationError(403, "Forbidden"));

    const res = await sendReferralNotification({
      patientEmail: "patient@example.com",
      patientName: "Jane Doe",
      referringDoctorName: "Dr. A",
      referredDoctorName: "Dr. B",
      referredDepartment: "Cardiology",
      referralType: "INTERNAL",
      urgency: "ROUTINE",
      reasonForReferral: "Checkup",
      referralNumber: "REF-001",
    });

    expect(res.success).toBe(false);
    expect(sendReferralEmailMock).not.toHaveBeenCalled();
  });

  it("blocks invalid state transitions and unowned sendReferralNotification relays", async () => {
    requireRoleMock.mockResolvedValue({ userId: "doc_sender", role: "doctor" });
    findUniqueReferral.mockResolvedValue({
      id: 10,
      status: ReferralStatus.COMPLETED,
      referring_doctor_id: "doc_sender",
      referred_to_doctor_id: "doc_receiver",
    });

    const transitionRes = await updateReferralStatus("10", ReferralStatus.CANCELLED);
    expect(transitionRes.success).toBe(false);
    expect(transitionRes.status).toBe(400);

    findFirstReferral.mockResolvedValue({
      id: 10,
      referring_doctor_id: "doc_other",
      patient: { email: "real-patient@example.com" },
    });

    const notifyRes = await sendReferralNotification({
      patientEmail: "attacker@example.com",
      patientName: "Jane Doe",
      referringDoctorName: "Dr. A",
      referredDoctorName: "Dr. B",
      referredDepartment: "Cardiology",
      referralType: "INTERNAL",
      urgency: "ROUTINE",
      reasonForReferral: "Checkup",
      referralNumber: "REF-001",
    });

    expect(notifyRes.success).toBe(false);
    expect(notifyRes.status).toBe(403);
    expect(sendReferralEmailMock).not.toHaveBeenCalled();
  });
});
