import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireRole, mockFindLab, mockUpdateLab, mockFindStaff, mockRevalidate } =
  vi.hoisted(() => ({
    mockRequireRole: vi.fn(),
    mockFindLab: vi.fn(),
    mockUpdateLab: vi.fn(),
    mockFindStaff: vi.fn(),
    mockRevalidate: vi.fn(),
  }));

vi.mock("@/lib/auth-guard", () => ({
  requireRole: mockRequireRole,
  isAuthorizationError: (err: unknown) =>
    typeof err === "object" && err !== null && "status" in err && "message" in err,
}));

vi.mock("@/lib/db", () => ({
  default: {
    labTest: {
      findUnique: mockFindLab,
      update: mockUpdateLab,
    },
    staff: {
      findUnique: mockFindStaff,
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidate,
}));

vi.mock("@/lib/logger", () => ({
  logServerError: vi.fn(),
}));

import {
  updateLabSpecimenStatus,
  verifyLabResult,
} from "@/app/actions/lab";
import { evaluateLabOutOfRange } from "@/utils/services/lab";

describe("lab actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ userId: "staff_1", role: "lab_technician" });
    mockFindLab.mockResolvedValue({
      id: 10,
      specimen_status: "PENDING_COLLECTION",
      medical_record: { patient_id: "pat_1" },
    });
    mockFindStaff.mockResolvedValue({ id: "staff_1" });
    mockUpdateLab.mockImplementation(async ({ data }) => ({ id: 10, ...data }));
  });

  it("evaluates numeric out-of-range values accurately", () => {
    expect(evaluateLabOutOfRange("14.2", 12, 16)).toBe(false);
    expect(evaluateLabOutOfRange("9.8", 12, 16)).toBe(true);
    expect(evaluateLabOutOfRange("18.1", 12, 16)).toBe(true);
    expect(evaluateLabOutOfRange("Positive", 0, 1)).toBe(false);
  });

  it("updates specimen status and transitions to IN_PROGRESS", async () => {
    const res = await updateLabSpecimenStatus({
      labTestId: 10,
      specimenStatus: "COLLECTED",
    });

    expect(res.success).toBe(true);
    expect(mockUpdateLab).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        data: { specimen_status: "COLLECTED", status: "IN_PROGRESS" },
      })
    );
    expect(mockRevalidate).toHaveBeenCalledWith("/lab_technician");
  });

  it("blocks direct VERIFIED transition without result verification", async () => {
    const res = await updateLabSpecimenStatus({
      labTestId: 10,
      specimenStatus: "VERIFIED",
    });

    expect(res.success).toBe(false);
    expect(res.status).toBe(400);
    expect(mockUpdateLab).not.toHaveBeenCalled();
  });

  it("rejects inverted norm bounds in verifyLabResult", async () => {
    const res = await verifyLabResult({
      labTestId: 10,
      result: "100",
      normMin: 120,
      normMax: 80,
    });

    expect(res.success).toBe(false);
    expect(res.status).toBe(400);
    expect(mockUpdateLab).not.toHaveBeenCalled();
  });

  it("auto-flags out-of-range results and records verifier metadata", async () => {
    const res = await verifyLabResult({
      labTestId: 10,
      result: "210",
      unit: "mg/dL",
      normMin: 70,
      normMax: 100,
    });

    expect(res.success).toBe(true);
    expect(mockUpdateLab).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        data: expect.objectContaining({
          result: "210",
          unit: "mg/dL",
          is_flagged: true,
          status: "COMPLETED",
          specimen_status: "VERIFIED",
          verified_by_id: "staff_1",
        }),
      })
    );
  });

  it("allows Admin without a Staff row to verify cleanly with null verifier ID", async () => {
    mockRequireRole.mockResolvedValue({ userId: "admin_1", role: "admin" });
    mockFindStaff.mockResolvedValue(null);

    const res = await verifyLabResult({
      labTestId: 10,
      result: "85",
      unit: "mg/dL",
      normMin: 70,
      normMax: 100,
    });

    expect(res.success).toBe(true);
    expect(mockUpdateLab).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          verified_by_id: null,
          is_flagged: false,
        }),
      })
    );
  });
});
