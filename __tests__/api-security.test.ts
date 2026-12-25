import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockTransaction, mockTx, mockDb } = vi.hoisted(() => {
  const mockAuth = vi.fn();
  const mockTransaction = vi.fn();
  const mockTx = {
    payment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };
  const mockDb = {
    $transaction: (fn: (tx: typeof mockTx) => unknown) => mockTransaction(fn),
    doctor: { findMany: vi.fn(), findUnique: vi.fn() },
    patient: { findUnique: vi.fn(), findMany: vi.fn() },
    appointment: { findMany: vi.fn() },
  };
  return { mockAuth, mockTransaction, mockTx, mockDb };
});

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockDb,
}));

import { POST as updateStatusPost } from "@/app/api/payments/updateStatus/route.js";
import { POST as paymongoWebhookPost } from "@/app/api/payments/webhooks/paymongo/route";
import { POST as createCheckoutSessionPost } from "@/app/api/payments/createCheckoutSession/route";
import { POST as createPaymentMethodPost } from "@/app/api/payment/createpaymentmethod/route";
import { GET as doctorsGet } from "@/app/api/doctors/route";
import { GET as referralsGet } from "@/app/api/referrals/route";
import { GET as searchSuggestionsGet } from "@/app/api/search-suggestions/route";
import { getPaymongoAuthHeader, validatePaymongoWebhook } from "@/lib/paymongo";

describe("API authorization and webhook security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction.mockImplementation(async (fn) => fn(mockTx));
    process.env.WEBHOOK_SECRET = "whsec_test_secret_123";
  });

  it("rejects unauthenticated and patient calls to updateStatus", async () => {
    mockAuth.mockResolvedValue({ userId: null, sessionClaims: null });
    const unauthRes = await updateStatusPost(
      new Request("http://localhost/api/payments/updateStatus", {
        method: "POST",
        body: JSON.stringify({ paymentId: 1, method: "CASH", amount: 500 }),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    const patRes = await updateStatusPost(
      new Request("http://localhost/api/payments/updateStatus", {
        method: "POST",
        body: JSON.stringify({ paymentId: 1, method: "CASH", amount: 500 }),
      })
    );
    expect(patRes.status).toBe(403);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("updates payment status atomically for cashier", async () => {
    mockAuth.mockResolvedValue({
      userId: "cashier_1",
      sessionClaims: { metadata: { role: "cashier" } },
    });
    mockTx.payment.findUnique.mockResolvedValue({
      id: 1,
      total_amount: 1000,
      discount: 100,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.update.mockResolvedValue({ id: 1, status: "PAID", amount_paid: 900 });

    const res = await updateStatusPost(
      new Request("http://localhost/api/payments/updateStatus", {
        method: "POST",
        body: JSON.stringify({ paymentId: 1, method: "CARD", amount: 900 }),
      })
    );
    expect(res.status).toBe(200);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockTx.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ amount_paid: 900, status: "PAID" }),
      })
    );
  });

  it("verifies PayMongo HMAC-SHA256 webhook signatures and rejects forged payloads", async () => {
    const rawBody = JSON.stringify({ data: { attributes: { type: "payment.paid" } } });
    const now = Math.floor(Date.now() / 1000);
    const validSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${rawBody}`)
      .digest("hex");

    expect(
      validatePaymongoWebhook(rawBody, `t=${now},te=${validSig},li=`, "whsec_test_secret_123", {
        isLiveMode: false,
        nowSeconds: now,
      })
    ).toBe(true);

    expect(
      validatePaymongoWebhook(rawBody, `t=${now},te=deadbeef,li=`, "whsec_test_secret_123", {
        isLiveMode: false,
        nowSeconds: now,
      })
    ).toBe(false);

    expect(
      validatePaymongoWebhook(rawBody, `t=${now - 600},te=${validSig},li=`, "whsec_test_secret_123", {
        isLiveMode: false,
        nowSeconds: now,
      })
    ).toBe(false);

    const forgedRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=forged` },
        body: rawBody,
      })
    );
    expect(forgedRes.status).toBe(401);
  });

  it("rejects non-integer paymentId in updateStatus with 400", async () => {
    mockAuth.mockResolvedValue({
      userId: "cashier_1",
      sessionClaims: { metadata: { role: "cashier" } },
    });

    const res = await updateStatusPost(
      new Request("http://localhost/api/payments/updateStatus", {
        method: "POST",
        body: JSON.stringify({ paymentId: "abc", method: "CASH", amount: 500 }),
      })
    );
    expect(res.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("validates checkout session requests and encodes PayMongo basic auth with trailing colon", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    process.env.PAYMONGO_SECRET = "sk_test_example";

    expect(getPaymongoAuthHeader("sk_test_example")).toBe(
      `Basic ${Buffer.from("sk_test_example:").toString("base64")}`
    );

    const invalidMethodRes = await createCheckoutSessionPost(
      new Request("http://localhost/api/payments/createCheckoutSession", {
        method: "POST",
        body: JSON.stringify({
          amount: 10000,
          paymentMethod: "grabpay",
          successUrl: "http://localhost/payment/success",
          cancelUrl: "http://localhost/payment/failed",
        }),
      })
    );
    expect(invalidMethodRes.status).toBe(400);
  });

  it("returns 410 Gone for raw card createpaymentmethod relay", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    const res = await createPaymentMethodPost();
    expect(res.status).toBe(410);
  });

  it("requires authentication on /api/doctors, /api/referrals, and /api/search-suggestions", async () => {
    mockAuth.mockResolvedValue({ userId: null, sessionClaims: null });

    expect((await doctorsGet()).status).toBe(401);
    expect(
      (await referralsGet(new Request("http://localhost/api/referrals?patientId=1&doctorId=2"))).status
    ).toBe(401);
    expect(
      (await searchSuggestionsGet(new NextRequest("http://localhost/api/search-suggestions?q=ann&type=from"))).status
    ).toBe(401);
  });
});
