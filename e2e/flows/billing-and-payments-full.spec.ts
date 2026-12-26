import "../helpers/load-env";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { E2E_MARKER, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

test.describe("Layer 3 — Full Billing, Invoicing & Mocked Checkout Flow", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} Billing-${runId}`;
  const serviceName = `${E2E_MARKER} Cardiac Panel ${runId}`;

  let createdServiceId: number | null = null;
  let createdAppointmentId: number | null = null;

  test.beforeAll(async () => {
    const [patient, doctor] = await Promise.all([
      db.patient.findFirstOrThrow({
        where: { email: "e2e.patient+clerk_test@example.com" },
        select: { id: true },
      }),
      db.doctor.findFirstOrThrow({
        where: { email: "e2e.doctor+clerk_test@example.com" },
        select: { id: true },
      }),
    ]);

    const service = await db.services.create({
      data: {
        service_name: serviceName,
        price: 750,
        description: `${runTag} Synthetic diagnostic panel for E2E billing`,
      },
    });
    createdServiceId = service.id;

    const appointment = await db.appointment.create({
      data: {
        patient_id: patient.id,
        doctor_id: doctor.id,
        appointment_date: new Date(),
        time: "14:00",
        type: "General Consultation",
        status: "SCHEDULED",
        note: `${runTag} Scheduled consultation for billing verification`,
      },
    });
    createdAppointmentId = appointment.id;
  });

  test.afterAll(async () => {
    if (createdAppointmentId) {
      const payments = await db.payment.findMany({
        where: { appointment_id: createdAppointmentId },
        select: { id: true },
      });
      const paymentIds = payments.map((p) => p.id);
      if (paymentIds.length > 0) {
        await db.patientBills.deleteMany({
          where: { bill_id: { in: paymentIds } },
        });
        await db.payment.deleteMany({
          where: { id: { in: paymentIds } },
        });
      }
      await db.appointment.deleteMany({
        where: { id: createdAppointmentId },
      });
    }
    if (createdServiceId) {
      await db.patientBills.deleteMany({
        where: { service_id: createdServiceId },
      });
      await db.services.deleteMany({
        where: { id: createdServiceId },
      });
    }
  });

  test("cashier adds itemized bills and generates final bill, admin audits billing log, and checkout + patient views succeed", async ({
    browser,
  }) => {
    test.setTimeout(150_000);
    expect(createdAppointmentId).not.toBeNull();
    expect(createdServiceId).not.toBeNull();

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
      // 1. Cashier opens appointment billing tab, adds itemized service bill, and generates final bill
      const apptBillingUrl = `/record/appointments/${createdAppointmentId}?category=billing`;
      const cashierRes = await cashierPage.goto(apptBillingUrl, {
        waitUntil: "domcontentloaded",
      });
      expect(cashierRes?.status()).toBeLessThan(400);

      await expect(cashierPage.getByRole("heading", { name: /Patient Bills/i })).toBeVisible({
        timeout: 15_000,
      });

      const addBillBtn = cashierPage.getByRole("button", { name: /Add Bill/i });
      const generateBillBtn = cashierPage.getByRole("button", {
        name: /Generate Final Bill/i,
      });
      await expect(addBillBtn).toBeVisible();
      await expect(generateBillBtn).toBeVisible();

      await addBillBtn.click();
      const addDialog = cashierPage.getByRole("dialog");
      await expect(addDialog).toBeVisible();

      await addDialog.getByRole("combobox").first().click();
      await cashierPage
        .getByRole("option", { name: serviceName })
        .first()
        .click();

      const unitCostInput = addDialog.locator('input[name="unit_cost"]');
      await expect(unitCostInput).toHaveValue("750.00");

      await addDialog.locator('input[name="quantity"]').fill("2");
      const totalCostInput = addDialog.locator('input[name="total_cost"]');
      await expect(totalCostInput).toHaveValue("1500.00");

      await addDialog.getByRole("button", { name: /Submit Bill/i }).click();
      await expect(
        cashierPage.getByText(/Patient bill added successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(addDialog).toBeHidden({ timeout: 10_000 });

      await expect(cashierPage.getByText(serviceName)).toBeVisible({
        timeout: 15_000,
      });
      await expect(cashierPage.getByText("₱1500.00").first()).toBeVisible();

      // Cashier must not see admin-only delete actions on bill line items
      await expect(
        cashierPage.locator("table").getByRole("button", { name: /Delete/i })
      ).toHaveCount(0);

      // Generate final bill with 10% discount (1500 -> discount 150 -> payable 1350)
      await generateBillBtn.click();
      const genDialog = cashierPage.getByRole("dialog");
      await expect(genDialog).toBeVisible();
      await expect(genDialog.getByText("₱1500.00")).toBeVisible();

      await genDialog.locator('input[name="discount"]').fill("10");
      await genDialog.getByRole("button", { name: /^Generate Bill$/i }).click();
      await expect(
        cashierPage.getByText(/Patient bill generated successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(genDialog).toBeHidden({ timeout: 10_000 });

      await cashierPage.reload({ waitUntil: "domcontentloaded" });
      await expect(cashierPage.getByText("₱1500.00").first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(cashierPage.getByText("₱150.00").first()).toBeVisible();
      await expect(cashierPage.getByText("₱1350.00").first()).toBeVisible();

      const payment = await db.payment.findFirstOrThrow({
        where: { appointment_id: createdAppointmentId! },
      });
      expect(payment.total_amount).toBe(1500);
      expect(payment.discount).toBe(150);

      const updatedAppointment = await db.appointment.findUniqueOrThrow({
        where: { id: createdAppointmentId! },
      });
      expect(updatedAppointment.status).toBe("COMPLETED");

      // 2. Admin verifies billing log search and appointment billing view (with admin controls)
      const adminBillingRes = await adminPage.goto(
        "/record/billing?q=E2E%20Patient",
        { waitUntil: "domcontentloaded" }
      );
      expect(adminBillingRes?.status()).toBeLessThan(400);
      await expect(
        adminPage.getByRole("heading", { name: /Billing Records Log/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(adminPage.getByText(`#${payment.id}`).first()).toBeVisible({
        timeout: 15_000,
      });

      const adminApptRes = await adminPage.goto(apptBillingUrl, {
        waitUntil: "domcontentloaded",
      });
      expect(adminApptRes?.status()).toBeLessThan(400);
      await expect(adminPage.getByText(serviceName)).toBeVisible({
        timeout: 15_000,
      });
      await expect(
        adminPage.getByRole("button", { name: /Add Bill/i })
      ).toBeVisible();

      // 3. Cashier opens /record/payments/[id] and triggers safe mocked PayMongo checkout
      const paymentDetailRes = await cashierPage.goto(
        `/record/payments/${payment.id}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(paymentDetailRes?.status()).toBeLessThan(400);
      await expect(
        cashierPage.getByRole("heading", { name: /Payment Details/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(cashierPage.getByText(serviceName)).toBeVisible();
      await expect(cashierPage.getByText("₱1350.00").first()).toBeVisible();

      await cashierPage
        .getByRole("button", { name: /Pay Now — ₱1350\.00/i })
        .click();
      await cashierPage.getByRole("button", { name: /GCash/i }).click();
      await cashierPage
        .getByRole("button", { name: /Continue to Secure Checkout/i })
        .click();

      await cashierPage.waitForURL(/\/payment\/success.*mock=e2e/, {
        timeout: 20_000,
      });
      await expect(
        cashierPage.getByRole("heading", { name: /Payment Successful/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(
        cashierPage.getByRole("link", { name: /Back to Dashboard/i })
      ).toBeVisible();

      // Verify /payment/failed outcome view renders cleanly for cancelled/failed checkout
      const failedRes = await cashierPage.goto(
        `/payment/failed?payment_id=${payment.id}&error_code=insufficient_funds`,
        { waitUntil: "domcontentloaded" }
      );
      expect(failedRes?.status()).toBeLessThan(400);
      await expect(
        cashierPage.getByRole("heading", { name: /Payment Failed/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(
        cashierPage.getByText(/Insufficient funds in your account/i)
      ).toBeVisible();

      // 4. Patient inspects /record/billing/patient (including free-text search) and opens own billing detail
      const patientBillingRes = await patientPage.goto(
        "/record/billing/patient?q=E2E%20Patient",
        { waitUntil: "domcontentloaded" }
      );
      expect(patientBillingRes?.status()).toBeLessThan(400);
      await expect(
        patientPage.getByRole("heading", { name: /My Billing History/i })
      ).toBeVisible({ timeout: 15_000 });

      const paymentRow = patientPage
        .locator("tr", { hasText: `#${payment.id}` })
        .first();
      await expect(paymentRow).toBeVisible({ timeout: 15_000 });
      await expect(paymentRow.getByText("₱1350.00")).toBeVisible();

      await paymentRow.getByRole("link", { name: /View/i }).click();
      await patientPage.waitForURL(
        new RegExp(`/record/appointments/${createdAppointmentId}\\?category=billing`),
        { timeout: 15_000 }
      );
      await expect(patientPage.getByText(serviceName)).toBeVisible({
        timeout: 15_000,
      });
      await expect(
        patientPage.getByRole("button", { name: /Add Bill/i })
      ).toHaveCount(0);

      cashierHealth.assertHealthy("cashier billing & mocked checkout");
      adminHealth.assertHealthy("admin billing audit");
      patientHealth.assertHealthy("patient billing history & view");
    } finally {
      await Promise.all([
        cashierContext.close(),
        adminContext.close(),
        patientContext.close(),
      ]);
    }
  });
});
