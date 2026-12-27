import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireRole,
  mockFindPayment,
  mockUpdatePayment,
  mockCreateTender,
  mockRevalidate,
} = vi.hoisted(() => ({
  mockRequireRole: vi.fn(),
  mockFindPayment: vi.fn(),
  mockUpdatePayment: vi.fn(),
  mockCreateTender: vi.fn(),
  mockRevalidate: vi.fn(),
}));

vi.mock("@/lib/auth-guard", () => ({
  requireRole: mockRequireRole,
  isAuthorizationError: (err: unknown) =>
    typeof err === "object" && err !== null && "status" in err && "message" in err,
}));

vi.mock("@/lib/db", () => ({
  default: {
    payment: {
      findUnique: mockFindPayment,
      update: mockUpdatePayment,
    },
    paymentTender: {
      create: mockCreateTender,
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        payment: {
          findUnique: mockFindPayment,
          update: mockUpdatePayment,
        },
        paymentTender: {
          create: mockCreateTender,
        },
      }),
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidate,
}));

vi.mock("@/lib/logger", () => ({
  logServerError: vi.fn(),
}));

import { applyEsoaAdjustments, recordPaymentTender } from "@/app/actions/cashier";

describe("cashier actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ userId: "cashier_1", role: "cashier" });
    mockFindPayment.mockResolvedValue({
      id: 21,
      bill_date: new Date("2026-12-27T00:00:00Z"),
      soa_number: null,
      discount_type: "NONE",
      discount: 0,
      philhealth_amount: 0,
      hmo_covered_amount: 0,
      total_amount: 1120,
      amount_paid: 0,
      bills: [{ total_cost: 1120 }],
      tenders: [],
    });
    mockUpdatePayment.mockImplementation(async ({ data }) => ({ id: 21, ...data }));
    mockCreateTender.mockImplementation(async ({ data }) => ({ id: 1, ...data }));
  });

  it("rejects SC/PWD adjustment without OSCA/PWD ID", async () => {
    const res = await applyEsoaAdjustments({
      paymentId: 21,
      discountType: "SENIOR_CITIZEN",
      oscaPwdId: "",
    });

    expect(res.success).toBe(false);
    expect(res.status).toBe(400);
    expect(mockUpdatePayment).not.toHaveBeenCalled();
  });

  it("applies RA 9994 SC discount and persists vat_exempt_amount and SOA number", async () => {
    const res = await applyEsoaAdjustments({
      paymentId: 21,
      discountType: "SENIOR_CITIZEN",
      oscaPwdId: "OSCA-12345",
      philhealthAmount: 200,
    });

    expect(res.success).toBe(true);
    expect(mockUpdatePayment).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          discount_type: "SENIOR_CITIZEN",
          osca_pwd_id: "OSCA-12345",
          vat_exempt_amount: 120,
          discount: 200,
          philhealth_amount: 200,
          soa_number: "SOA-20261227-21",
        }),
      })
    );
  });

  it("rejects overpayment tender above remaining balance", async () => {
    const res = await recordPaymentTender({
      paymentId: 21,
      method: "GCASH",
      amount: 1500,
    });

    expect(res.success).toBe(false);
    expect(res.status).toBe(400);
    expect(mockCreateTender).not.toHaveBeenCalled();
  });

  it("records partial tender and transitions invoice to PART", async () => {
    const res = await recordPaymentTender({
      paymentId: 21,
      method: "GCASH",
      amount: 500,
      referenceNo: "GC-999",
    });

    expect(res.success).toBe(true);
    expect(mockCreateTender).toHaveBeenCalled();
    expect(mockUpdatePayment).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount_paid: 500,
          status: "PART",
          payment_method: "GCASH",
        }),
      })
    );
  });
});
