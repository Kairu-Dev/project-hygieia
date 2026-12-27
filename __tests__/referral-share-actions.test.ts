import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireRole,
  mockFindReferral,
  mockUpdateReferral,
  mockFindLabs,
  mockFindFindings,
  mockRevalidate,
} = vi.hoisted(() => ({
  mockRequireRole: vi.fn(),
  mockFindReferral: vi.fn(),
  mockUpdateReferral: vi.fn(),
  mockFindLabs: vi.fn(),
  mockFindFindings: vi.fn(),
  mockRevalidate: vi.fn(),
}));

vi.mock("@/lib/auth-guard", () => ({
  requireRole: mockRequireRole,
  isAuthorizationError: (err: unknown) =>
    typeof err === "object" && err !== null && "status" in err && "message" in err,
}));

vi.mock("@/lib/db", () => ({
  default: {
    referral: {
      findUnique: mockFindReferral,
      update: mockUpdateReferral,
    },
    labTest: { findMany: mockFindLabs },
    bodyFinding: { findMany: mockFindFindings },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidate,
}));

vi.mock("@/lib/logger", () => ({
  logServerError: vi.fn(),
}));

import {
  generateReferralShareLink,
  revokeReferralShareLink,
  verifyReferralShareAccess,
} from "@/app/actions/referral-share";
import { hashSharePin } from "@/lib/referral-share";

describe("referral share server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ userId: "doc_1", role: "doctor" });
    mockFindLabs.mockResolvedValue([]);
    mockFindFindings.mockResolvedValue([]);
    mockUpdateReferral.mockResolvedValue({});
  });

  it("blocks share link generation without patient RA 10173 consent", async () => {
    mockFindReferral.mockResolvedValue({
      id: 7,
      referring_doctor_id: "doc_1",
      referred_to_doctor_id: null,
      patient_consent_at: null,
    });

    const res = await generateReferralShareLink(7);
    expect(res.success).toBe(false);
    expect(res.status).toBe(400);
    expect(mockUpdateReferral).not.toHaveBeenCalled();
  });

  it("generates token and one-time 6-digit PIN when consented", async () => {
    mockFindReferral.mockResolvedValue({
      id: 7,
      referring_doctor_id: "doc_1",
      referred_to_doctor_id: null,
      patient_consent_at: new Date(),
    });

    const res = await generateReferralShareLink(7, 48);
    expect(res.success).toBe(true);
    expect(res.data?.pin).toMatch(/^\d{6}$/);
    expect(res.data?.sharePath).toContain("/referral/share/");
    expect(mockUpdateReferral).toHaveBeenCalled();
  });

  it("revokes an active share link cleanly", async () => {
    mockFindReferral.mockResolvedValue({
      id: 7,
      referring_doctor_id: "doc_1",
      referred_to_doctor_id: null,
    });

    const res = await revokeReferralShareLink(7);
    expect(res.success).toBe(true);
    expect(mockUpdateReferral).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          share_token: null,
          share_pin_hash: null,
          share_expires_at: null,
        },
      })
    );
  });

  it("returns scoped zero-email PHI only when PIN and expiry are valid", async () => {
    const pin = "654321";
    mockFindReferral.mockResolvedValue({
      referral_number: "REF-100",
      referred_department: "cardiology",
      referral_type: "consultation",
      reason_for_referral: "Chest tightness",
      diagnosis: "R07.9",
      allergies: "Penicillin",
      current_medications: "Aspirin",
      clinical_notes: null,
      urgency: "URGENT",
      referral_date: new Date("2026-12-27T00:00:00Z"),
      share_pin_hash: hashSharePin(pin),
      share_expires_at: new Date(Date.now() + 60_000),
      patient_consent_at: new Date(),
      pinned_lab_ids: [],
      pinned_finding_ids: [],
      referring_doctor: { name: "Dr. Cruz", specialization: "IM" },
      patient: {
        first_name: "Ana",
        last_name: "Reyes",
        gender: "FEMALE",
        date_of_birth: new Date("1990-01-01T00:00:00Z"),
      },
    });

    const wrong = await verifyReferralShareAccess({ token: "tok_abc", pin: "000000" });
    expect(wrong.success).toBe(false);
    if (!wrong.success) {
      expect(wrong.error).toBe("Invalid or expired referral link");
    }

    const ok = await verifyReferralShareAccess({ token: "tok_abc", pin });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.patientSummary.displayName).toBe("Ana R.");
      expect(ok.data.referralNumber).toBe("REF-100");
    }
  });
});
