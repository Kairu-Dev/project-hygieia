import "../helpers/load-env";
import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { E2E_MARKER, E2E_PERSONAS, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

function signPaymongoPayload(rawBody: string, secret: string): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `t=${timestamp},te=${signature},li=`;
}

test.describe("Layer 3 — Payment Settlement Boundaries (HMAC Webhook & Manual Cash)", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} PaySettle-${runId}`;

  let createdServiceId: number | null = null;
  let webhookAppointmentId: number | null = null;
  let webhookPaymentId: number | null = null;
  let webhookReceiptNumber: number | null = null;
  let manualAppointmentId: number | null = null;
  let manualPaymentId: number | null = null;

  test.beforeAll(async () => {
    const patientEmail = E2E_PERSONAS.find((p) => p.role === "patient")!.email;
    const doctorEmail = E2E_PERSONAS.find((p) => p.role === "doctor")!.email;

    const [patient, doctor] = await Promise.all([
      db.patient.findFirstOrThrow({
        where: { email: patientEmail },
        select: { id: true },
      }),
      db.doctor.findFirstOrThrow({
        where: { email: doctorEmail },
        select: { id: true },
      }),
    ]);

    const service = await db.services.create({
      data: {
        service_name: `${runTag} Settlement Diagnostic`,
        price: 1000,
        description: `${runTag} Synthetic diagnostic service for settlement tests`,
      },
    });
    createdServiceId = service.id;

    const [webhookAppt, manualAppt] = await Promise.all([
      db.appointment.create({
        data: {
          patient_id: patient.id,
          doctor_id: doctor.id,
          appointment_date: new Date(),
          time: "10:00 AM",
          type: "General Consultation",
          status: "COMPLETED",
          note: `${runTag} Webhook settlement fixture`,
        },
      }),
      db.appointment.create({
        data: {
          patient_id: patient.id,
          doctor_id: doctor.id,
          appointment_date: new Date(),
          time: "11:00 AM",
          type: "General Consultation",
          status: "COMPLETED",
          note: `${runTag} Manual cash settlement fixture`,
        },
      }),
    ]);

    webhookAppointmentId = webhookAppt.id;
    manualAppointmentId = manualAppt.id;

    const [webhookPayment, manualPayment] = await Promise.all([
      db.payment.create({
        data: {
          patient_id: patient.id,
          appointment_id: webhookAppt.id,
          bill_date: new Date(),
          payment_date: new Date(),
          total_amount: 1000,
          discount: 100,
          amount_paid: 0,
          status: "UNPAID",
          payment_method: "CASH",
        },
      }),
      db.payment.create({
        data: {
          patient_id: patient.id,
          appointment_id: manualAppt.id,
          bill_date: new Date(),
          payment_date: new Date(),
          total_amount: 1000,
          discount: 100,
          amount_paid: 0,
          status: "UNPAID",
          payment_method: "CASH",
        },
      }),
    ]);

    webhookPaymentId = webhookPayment.id;
    webhookReceiptNumber = webhookPayment.receipt_number;
    manualPaymentId = manualPayment.id;

    await db.patientBills.createMany({
      data: [
        {
          bill_id: webhookPayment.id,
          service_id: service.id,
          service_date: new Date(),
          quantity: 1,
          unit_cost: 1000,
          total_cost: 1000,
        },
        {
          bill_id: manualPayment.id,
          service_id: service.id,
          service_date: new Date(),
          quantity: 1,
          unit_cost: 1000,
          total_cost: 1000,
        },
      ],
    });
  });

  test.afterAll(async () => {
    const paymentIds = [webhookPaymentId, manualPaymentId].filter(
      (id): id is number => id !== null
    );
    const appointmentIds = [webhookAppointmentId, manualAppointmentId].filter(
      (id): id is number => id !== null
    );

    if (paymentIds.length > 0) {
      await db.patientBills.deleteMany({
        where: { bill_id: { in: paymentIds } },
      });
      await db.payment.deleteMany({
        where: { id: { in: paymentIds } },
      });
    }
    if (appointmentIds.length > 0) {
      await db.appointment.deleteMany({
        where: { id: { in: appointmentIds } },
      });
    }
    if (createdServiceId !== null) {
      await db.patientBills.deleteMany({
        where: { service_id: createdServiceId },
      });
      await db.services.deleteMany({
        where: { id: createdServiceId },
      });
    }
  });

  test("HMAC-signed PayMongo checkout completion webhook settles UNPAID bill to PAID idempotently and hides Pay Now", async ({
    browser,
    request,
  }) => {
    test.setTimeout(90_000);
    expect(webhookPaymentId).not.toBeNull();
    expect(webhookReceiptNumber).not.toBeNull();

    const webhookSecret = process.env.WEBHOOK_SECRET;
    expect(
      webhookSecret,
      "WEBHOOK_SECRET must be configured in the test environment to sign PayMongo webhook payloads"
    ).toBeTruthy();

    const rawBody = JSON.stringify({
      data: {
        id: `evt_e2e_${runId}`,
        type: "event",
        attributes: {
          type: "checkout_session.payment.paid",
          data: {
            id: `cs_e2e_${runId}`,
            type: "checkout_session",
            attributes: {
              reference_number: String(webhookReceiptNumber),
              metadata: {
                payment_id: String(webhookPaymentId),
                receipt_number: String(webhookReceiptNumber),
              },
              payments: [
                {
                  attributes: {
                    amount: 90000,
                    status: "paid",
                  },
                },
              ],
            },
          },
        },
      },
    });

    const signature = signPaymongoPayload(rawBody, webhookSecret!);

    const firstRes = await request.post("/api/payments/webhooks/paymongo", {
      headers: {
        "content-type": "application/json",
        "paymongo-signature": signature,
      },
      data: rawBody,
    });
    expect(firstRes.status()).toBe(200);
    expect(await firstRes.json()).toEqual({ success: true, settled: true });

    const settledPayment = await db.payment.findUniqueOrThrow({
      where: { id: webhookPaymentId! },
    });
    expect(settledPayment.status).toBe("PAID");
    expect(settledPayment.amount_paid).toBe(900);
    expect(settledPayment.payment_method).toBe("CARD");

    const replayRes = await request.post("/api/payments/webhooks/paymongo", {
      headers: {
        "content-type": "application/json",
        "paymongo-signature": signature,
      },
      data: rawBody,
    });
    expect(replayRes.status()).toBe(200);
    expect(await replayRes.json()).toEqual({ success: true, alreadyPaid: true });

    const replayedPayment = await db.payment.findUniqueOrThrow({
      where: { id: webhookPaymentId! },
    });
    expect(replayedPayment.status).toBe("PAID");
    expect(replayedPayment.amount_paid).toBe(900);

    const cashierContext = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });
    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const cashierPage = await cashierContext.newPage();
    const patientPage = await patientContext.newPage();
    const cashierHealth = attachRuntimeHealthMonitor(cashierPage);
    const patientHealth = attachRuntimeHealthMonitor(patientPage);

    try {
      const pageRes = await cashierPage.goto(
        `/record/payments/${webhookPaymentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(pageRes?.status()).toBeLessThan(400);

      await expect(
        cashierPage.getByRole("heading", { name: /Payment Details/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(
        cashierPage.getByText("PAID", { exact: true }).first()
      ).toBeVisible();
      await expect(
        cashierPage.getByText("CARD", { exact: true }).first()
      ).toBeVisible();
      await expect(cashierPage.getByText("₱900.00").first()).toBeVisible();
      await expect(cashierPage.getByText(/Balance Due/i)).toHaveCount(0);
      await expect(
        cashierPage.getByRole("button", { name: /Pay Now/i })
      ).toHaveCount(0);

      const patientBillingRes = await patientPage.goto(
        "/record/billing/patient",
        { waitUntil: "domcontentloaded" }
      );
      expect(patientBillingRes?.status()).toBeLessThan(400);
      const patientRow = patientPage
        .locator("tr", { hasText: `#${webhookPaymentId}` })
        .first();
      await expect(patientRow).toBeVisible({ timeout: 15_000 });
      await expect(patientRow.getByText(/PAID/i)).toBeVisible();

      cashierHealth.assertHealthy("cashier webhook-settled payment details");
      patientHealth.assertHealthy("patient webhook-settled billing history");
    } finally {
      await Promise.all([cashierContext.close(), patientContext.close()]);
    }
  });

  test("authenticated cashier (PART) and admin (PAID) settle a bill via /api/payments/updateStatus and UI balances update", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    expect(manualPaymentId).not.toBeNull();

    const cashierContext = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });
    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });

    const cashierPage = await cashierContext.newPage();
    const adminPage = await adminContext.newPage();
    const patientPage = await patientContext.newPage();

    const cashierHealth = attachRuntimeHealthMonitor(cashierPage);
    const adminHealth = attachRuntimeHealthMonitor(adminPage);
    const patientHealth = attachRuntimeHealthMonitor(patientPage);

    try {
      const cashierBillingRes = await cashierPage.goto("/record/billing", {
        waitUntil: "domcontentloaded",
      });
      expect(cashierBillingRes?.status()).toBeLessThan(400);

      const partialRes = await cashierContext.request.post(
        "/api/payments/updateStatus",
        {
          data: {
            paymentId: manualPaymentId,
            method: "CASH",
            amount: 400,
          },
        }
      );
      expect(partialRes.status()).toBe(200);
      const partialJson = (await partialRes.json()) as {
        success: boolean;
        data: { status: string; amount_paid: number; payment_method: string };
      };
      expect(partialJson.success).toBe(true);
      expect(partialJson.data.status).toBe("PART");
      expect(partialJson.data.amount_paid).toBe(400);
      expect(partialJson.data.payment_method).toBe("CASH");

      const partialDb = await db.payment.findUniqueOrThrow({
        where: { id: manualPaymentId! },
      });
      expect(partialDb.status).toBe("PART");
      expect(partialDb.amount_paid).toBe(400);

      const cashierDetailRes = await cashierPage.goto(
        `/record/payments/${manualPaymentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(cashierDetailRes?.status()).toBeLessThan(400);
      await expect(
        cashierPage.getByText("PART", { exact: true }).first()
      ).toBeVisible({ timeout: 15_000 });
      await expect(cashierPage.getByText("₱400.00").first()).toBeVisible();
      await expect(cashierPage.getByText(/Balance Due/i)).toBeVisible();
      await expect(cashierPage.getByText("₱500.00").first()).toBeVisible();
      await expect(
        cashierPage.getByRole("button", { name: /Pay Now/i })
      ).toBeVisible();

      const adminBillingRes = await adminPage.goto("/record/billing", {
        waitUntil: "domcontentloaded",
      });
      expect(adminBillingRes?.status()).toBeLessThan(400);

      const finalRes = await adminContext.request.post(
        "/api/payments/updateStatus",
        {
          data: {
            paymentId: manualPaymentId,
            method: "CASH",
            amount: 500,
          },
        }
      );
      expect(finalRes.status()).toBe(200);
      const finalJson = (await finalRes.json()) as {
        success: boolean;
        data: { status: string; amount_paid: number; payment_method: string };
      };
      expect(finalJson.success).toBe(true);
      expect(finalJson.data.status).toBe("PAID");
      expect(finalJson.data.amount_paid).toBe(900);
      expect(finalJson.data.payment_method).toBe("CASH");

      const finalDb = await db.payment.findUniqueOrThrow({
        where: { id: manualPaymentId! },
      });
      expect(finalDb.status).toBe("PAID");
      expect(finalDb.amount_paid).toBe(900);

      const adminDetailRes = await adminPage.goto(
        `/record/payments/${manualPaymentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(adminDetailRes?.status()).toBeLessThan(400);
      await expect(
        adminPage.getByText("PAID", { exact: true }).first()
      ).toBeVisible({ timeout: 15_000 });
      await expect(adminPage.getByText("₱900.00").first()).toBeVisible();
      await expect(adminPage.getByText(/Balance Due/i)).toHaveCount(0);
      await expect(
        adminPage.getByRole("button", { name: /Pay Now/i })
      ).toHaveCount(0);

      const patientBillingRes = await patientPage.goto(
        "/record/billing/patient",
        { waitUntil: "domcontentloaded" }
      );
      expect(patientBillingRes?.status()).toBeLessThan(400);
      const settledRow = patientPage
        .locator("tr", { hasText: `#${manualPaymentId}` })
        .first();
      await expect(settledRow).toBeVisible({ timeout: 15_000 });
      await expect(settledRow.getByText(/PAID/i)).toBeVisible();

      cashierHealth.assertHealthy("cashier partial manual settlement");
      adminHealth.assertHealthy("admin final manual settlement");
      patientHealth.assertHealthy("patient settled manual billing history");
    } finally {
      await Promise.all([
        cashierContext.close(),
        adminContext.close(),
        patientContext.close(),
      ]);
    }
  });
});
