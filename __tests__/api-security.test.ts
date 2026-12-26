import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockTransaction, mockTx, mockDb } = vi.hoisted(() => {
  const mockAuth = vi.fn();
  const mockTransaction = vi.fn();
  const mockTx = {
    payment: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };
  const mockDb = {
    $transaction: (fn: (tx: typeof mockTx) => unknown) => mockTransaction(fn),
    doctor: { findMany: vi.fn(), findUnique: vi.fn() },
    patient: { findUnique: vi.fn(), findMany: vi.fn() },
    payment: { findUnique: vi.fn() },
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

  it("forwards payment_id and receipt_number metadata when creating a PayMongo checkout session", async () => {
    const prevE2E = process.env.E2E_TEST;
    delete process.env.E2E_TEST;
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockDb.payment.findUnique.mockResolvedValue({
      id: 42,
      patient_id: "pat_1",
      status: "UNPAID",
    });
    process.env.PAYMONGO_SECRET = "sk_test_example";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: "cs_test_123",
            type: "checkout_session",
            attributes: { checkout_url: "https://checkout.paymongo.com/cs_test_123" },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    try {
      const res = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 90000,
            paymentId: 42,
            referenceNumber: "1042",
            paymentMethod: "gcash",
            description: "Payment for Receipt #1042",
            successUrl: "http://localhost:3005/payment/success?payment_id=42",
            cancelUrl: "http://localhost:3005/payment/failed?payment_id=42",
          }),
        })
      );

      expect(res.status).toBe(200);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const sentPayload = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body)) as {
        data?: { attributes?: { metadata?: Record<string, string>; reference_number?: string } };
      };
      expect(sentPayload.data?.attributes?.reference_number).toBe("1042");
      expect(sentPayload.data?.attributes?.metadata).toEqual({
        payment_id: "42",
        receipt_number: "1042",
      });
    } finally {
      fetchSpy.mockRestore();
      if (prevE2E !== undefined) process.env.E2E_TEST = prevE2E;
    }
  });

  it("settles an UNPAID payment atomically on signed checkout_session.payment.paid webhook", async () => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            id: "cs_test_1",
            type: "checkout_session",
            attributes: {
              reference_number: "1042",
              metadata: { payment_id: "42", receipt_number: "1042" },
              payments: [
                {
                  id: "pay_test_1",
                  type: "payment",
                  attributes: { amount: 90000, currency: "PHP", status: "paid" },
                },
              ],
            },
          },
        },
      },
    };
    const rawBody = JSON.stringify(payload);
    const sig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${rawBody}`)
      .digest("hex");

    mockTx.payment.findUnique.mockResolvedValue({
      id: 42,
      receipt_number: 1042,
      total_amount: 1000,
      discount: 100,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.updateMany.mockResolvedValue({ count: 1 });

    const res = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${sig},li=` },
        body: rawBody,
      })
    );

    expect(res.status).toBe(200);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockTx.payment.findUnique).toHaveBeenCalledWith({ where: { id: 42 } });
    expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 42, status: { not: "PAID" } },
        data: expect.objectContaining({
          amount_paid: 900,
          status: "PAID",
          payment_method: "CARD",
        }),
      })
    );
  });

  it("settles payment.paid via fallback Receipt # description and handles partial payments", async () => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      data: {
        attributes: {
          type: "payment.paid",
          data: {
            id: "pay_test_2",
            type: "payment",
            attributes: {
              amount: 40000,
              description: "Payment for Receipt #2050",
            },
          },
        },
      },
    };
    const rawBody = JSON.stringify(payload);
    const sig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${rawBody}`)
      .digest("hex");

    mockTx.payment.findFirst.mockResolvedValue({
      id: 88,
      receipt_number: 2050,
      total_amount: 1000,
      discount: 100,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.updateMany.mockResolvedValue({ count: 1 });

    const res = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${sig},li=` },
        body: rawBody,
      })
    );

    expect(res.status).toBe(200);
    expect(mockTx.payment.findFirst).toHaveBeenCalledWith({
      where: { receipt_number: 2050 },
      orderBy: { id: "desc" },
    });
    expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 88, status: { not: "PAID" } },
        data: expect.objectContaining({
          amount_paid: 400,
          status: "PART",
          payment_method: "CARD",
        }),
      })
    );
  });

  it("treats replayed signed webhook on an already-PAID payment as idempotent no-op", async () => {
    const now = Math.floor(Date.now() / 1000);
    const rawBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            id: "cs_test_replay",
            type: "checkout_session",
            attributes: {
              metadata: { payment_id: "42" },
              payments: [{ attributes: { amount: 90000 } }],
            },
          },
        },
      },
    });
    const sig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${rawBody}`)
      .digest("hex");

    mockTx.payment.findUnique.mockResolvedValue({
      id: 42,
      receipt_number: 1042,
      total_amount: 1000,
      discount: 100,
      amount_paid: 900,
      status: "PAID",
    });

    const res = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${sig},li=` },
        body: rawBody,
      })
    );

    expect(res.status).toBe(200);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockTx.payment.updateMany).not.toHaveBeenCalled();
  });

  it("ignores failed payment attempts in checkout_session.payment.paid and settles decimal bills in exact centavos", async () => {
    const now = Math.floor(Date.now() / 1000);

    const mixedAttemptsBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            id: "cs_test_retry",
            type: "checkout_session",
            attributes: {
              metadata: { payment_id: "55" },
              payments: [
                { attributes: { amount: 45000, status: "failed" } },
                { attributes: { amount: 45000, status: "paid" } },
              ],
            },
          },
        },
      },
    });
    const mixedSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${mixedAttemptsBody}`)
      .digest("hex");

    mockTx.payment.findUnique.mockResolvedValue({
      id: 55,
      receipt_number: 1055,
      total_amount: 1000,
      discount: 100,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.updateMany.mockResolvedValue({ count: 1 });

    const mixedRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${mixedSig},li=` },
        body: mixedAttemptsBody,
      })
    );
    expect(mixedRes.status).toBe(200);
    expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 55, status: { not: "PAID" } },
        data: expect.objectContaining({
          amount_paid: 450,
          status: "PART",
        }),
      })
    );

    mockTx.payment.updateMany.mockClear();
    const failedOnlyBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            attributes: {
              metadata: { payment_id: "55" },
              payments: [{ attributes: { amount: 90000, status: "failed" } }],
              line_items: [{ amount: 90000, quantity: 1 }],
            },
          },
        },
      },
    });
    const failedOnlySig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${failedOnlyBody}`)
      .digest("hex");
    const failedOnlyRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${failedOnlySig},li=` },
        body: failedOnlyBody,
      })
    );
    expect(failedOnlyRes.status).toBe(200);
    expect(await failedOnlyRes.json()).toEqual({ success: true, ignored: true });
    expect(mockTx.payment.updateMany).not.toHaveBeenCalled();

    const decimalBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            attributes: {
              metadata: { payment_id: "56" },
              payments: [{ attributes: { amount: 1010, status: "paid" } }],
            },
          },
        },
      },
    });
    const decimalSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${decimalBody}`)
      .digest("hex");
    mockTx.payment.findUnique.mockResolvedValue({
      id: 56,
      receipt_number: 1056,
      total_amount: 10.3,
      discount: 0.2,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.updateMany.mockResolvedValue({ count: 1 });

    const decimalRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${decimalSig},li=` },
        body: decimalBody,
      })
    );
    expect(decimalRes.status).toBe(200);
    expect(mockTx.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 56, status: { not: "PAID" } },
        data: expect.objectContaining({
          amount_paid: 10.1,
          status: "PAID",
        }),
      })
    );
  });

  it("handles concurrent dual-event settlement race and ignores >32-bit reference numbers safely", async () => {
    const now = Math.floor(Date.now() / 1000);

    const raceBody = JSON.stringify({
      data: {
        attributes: {
          type: "payment.paid",
          data: {
            attributes: {
              amount: 90000,
              metadata: { payment_id: "42" },
            },
          },
        },
      },
    });
    const raceSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${raceBody}`)
      .digest("hex");

    mockTx.payment.findUnique.mockResolvedValue({
      id: 42,
      receipt_number: 1042,
      total_amount: 1000,
      discount: 100,
      amount_paid: 0,
      status: "UNPAID",
    });
    mockTx.payment.updateMany.mockResolvedValue({ count: 0 });

    const raceRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${raceSig},li=` },
        body: raceBody,
      })
    );
    expect(raceRes.status).toBe(200);
    expect(await raceRes.json()).toEqual({ success: true, alreadyPaid: true });

    mockTx.payment.findFirst.mockClear();
    const overflowBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            attributes: {
              reference_number: "20261226001",
              payments: [{ attributes: { amount: 50000, status: "paid" } }],
            },
          },
        },
      },
    });
    const overflowSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${overflowBody}`)
      .digest("hex");

    const overflowRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${overflowSig},li=` },
        body: overflowBody,
      })
    );
    expect(overflowRes.status).toBe(200);
    expect(await overflowRes.json()).toEqual({ success: true, ignored: true });
    expect(mockTx.payment.findFirst).not.toHaveBeenCalled();
  });

  it("omits receipt_number metadata when createCheckoutSession receives referenceNumber: null", async () => {
    const prevE2E = process.env.E2E_TEST;
    delete process.env.E2E_TEST;
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockDb.payment.findUnique.mockResolvedValue({
      id: 42,
      patient_id: "pat_1",
      status: "UNPAID",
    });
    process.env.PAYMONGO_SECRET = "sk_test_example";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: "cs_test_nullref",
            type: "checkout_session",
            attributes: { checkout_url: "https://checkout.paymongo.com/cs_test_nullref" },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    try {
      const res = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            paymentId: 42,
            referenceNumber: null,
            paymentMethod: "card",
            description: "Clinic bill",
            successUrl: "http://localhost:3005/payment/success?payment_id=42",
            cancelUrl: "http://localhost:3005/payment/failed?payment_id=42",
          }),
        })
      );

      expect(res.status).toBe(200);
      const sentPayload = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body)) as {
        data?: { attributes?: { metadata?: Record<string, string> } };
      };
      expect(sentPayload.data?.attributes?.metadata).toEqual({ payment_id: "42" });
    } finally {
      fetchSpy.mockRestore();
      if (prevE2E !== undefined) process.env.E2E_TEST = prevE2E;
    }
  });

  it("returns 400 for malformed JSON after valid signature and 200 ignored for unmatched/unknown events", async () => {
    const now = Math.floor(Date.now() / 1000);

    const malformedBody = "{not-valid-json";
    const malformedSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${malformedBody}`)
      .digest("hex");
    const badJsonRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${malformedSig},li=` },
        body: malformedBody,
      })
    );
    expect(badJsonRes.status).toBe(400);

    const unmatchedBody = JSON.stringify({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            attributes: {
              reference_number: "999999",
              payments: [{ attributes: { amount: 50000 } }],
            },
          },
        },
      },
    });
    const unmatchedSig = createHmac("sha256", "whsec_test_secret_123")
      .update(`${now}.${unmatchedBody}`)
      .digest("hex");
    mockTx.payment.findFirst.mockResolvedValue(null);

    const unmatchedRes = await paymongoWebhookPost(
      new Request("http://localhost/api/payments/webhooks/paymongo", {
        method: "POST",
        headers: { "paymongo-signature": `t=${now},te=${unmatchedSig},li=` },
        body: unmatchedBody,
      })
    );
    expect(unmatchedRes.status).toBe(200);
    expect(await unmatchedRes.json()).toEqual({ success: true, ignored: true });
    expect(mockTx.payment.updateMany).not.toHaveBeenCalled();
  });

  it("enforces payment ownership on createCheckoutSession for patient callers", async () => {
    const prevE2E = process.env.E2E_TEST;
    delete process.env.E2E_TEST;
    process.env.PAYMONGO_SECRET = "sk_test_example";

    try {
      mockAuth.mockResolvedValue({
        userId: "pat_1",
        sessionClaims: { metadata: { role: "patient" } },
      });
      mockDb.payment.findUnique.mockResolvedValueOnce({
        id: 99,
        patient_id: "pat_other",
        status: "UNPAID",
      });

      const forbiddenRes = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            paymentId: 99,
            paymentMethod: "gcash",
            successUrl: "http://localhost:3005/payment/success",
            cancelUrl: "http://localhost:3005/payment/failed",
          }),
        })
      );
      expect(forbiddenRes.status).toBe(403);

      const missingIdRes = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            referenceNumber: "1042",
            paymentMethod: "gcash",
            successUrl: "http://localhost:3005/payment/success",
            cancelUrl: "http://localhost:3005/payment/failed",
          }),
        })
      );
      expect(missingIdRes.status).toBe(400);

      const overflowIdRes = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            paymentId: "999999999999",
            paymentMethod: "gcash",
            successUrl: "http://localhost:3005/payment/success",
            cancelUrl: "http://localhost:3005/payment/failed",
          }),
        })
      );
      expect(overflowIdRes.status).toBe(400);

      mockDb.payment.findUnique.mockResolvedValueOnce({
        id: 100,
        patient_id: "pat_1",
        status: "PAID",
      });
      const alreadyPaidRes = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            paymentId: 100,
            paymentMethod: "gcash",
            successUrl: "http://localhost:3005/payment/success",
            cancelUrl: "http://localhost:3005/payment/failed",
          }),
        })
      );
      expect(alreadyPaidRes.status).toBe(409);

      mockDb.payment.findUnique.mockResolvedValueOnce(null);
      const notFoundRes = await createCheckoutSessionPost(
        new Request("http://localhost/api/payments/createCheckoutSession", {
          method: "POST",
          body: JSON.stringify({
            amount: 50000,
            paymentId: 404,
            paymentMethod: "gcash",
            successUrl: "http://localhost:3005/payment/success",
            cancelUrl: "http://localhost:3005/payment/failed",
          }),
        })
      );
      expect(notFoundRes.status).toBe(404);

      mockAuth.mockResolvedValue({
        userId: "cashier_1",
        sessionClaims: { metadata: { role: "cashier" } },
      });
      mockDb.payment.findUnique.mockResolvedValueOnce({
        id: 99,
        patient_id: "pat_other",
        status: "UNPAID",
      });
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: "cs_assisted",
              type: "checkout_session",
              attributes: { checkout_url: "https://checkout.paymongo.com/cs_assisted" },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );
      try {
        const assistedRes = await createCheckoutSessionPost(
          new Request("http://localhost/api/payments/createCheckoutSession", {
            method: "POST",
            body: JSON.stringify({
              amount: 50000,
              paymentId: 99,
              paymentMethod: "card",
              successUrl: "http://localhost:3005/payment/success",
              cancelUrl: "http://localhost:3005/payment/failed",
            }),
          })
        );
        expect(assistedRes.status).toBe(200);
      } finally {
        fetchSpy.mockRestore();
      }
    } finally {
      if (prevE2E !== undefined) process.env.E2E_TEST = prevE2E;
    }
  });
});
