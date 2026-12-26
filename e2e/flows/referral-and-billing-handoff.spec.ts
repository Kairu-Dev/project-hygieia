import { expect, test } from "@playwright/test";
import { E2E_MARKER, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

test.describe("Layer 3 — Cross-Role Referral, Clinical Records & Billing Handoff", () => {
  test("doctor, lab technician, cashier, and admin verify referrals, records, and safe mocked checkout", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const doctorContext = await browser.newContext({
      storageState: getAuthStatePath("doctor"),
    });
    const labContext = await browser.newContext({
      storageState: getAuthStatePath("lab_technician"),
    });
    const cashierContext = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });
    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });

    const doctorPage = await doctorContext.newPage();
    const labPage = await labContext.newPage();
    const cashierPage = await cashierContext.newPage();
    const adminPage = await adminContext.newPage();

    const doctorHealth = attachRuntimeHealthMonitor(doctorPage);
    const labHealth = attachRuntimeHealthMonitor(labPage);
    const cashierHealth = attachRuntimeHealthMonitor(cashierPage);
    const adminHealth = attachRuntimeHealthMonitor(adminPage);

    try {
      const [doctorRes, labRes, cashierRes, adminRes] = await Promise.all([
        doctorPage.goto("/doctor/referral-management", {
          waitUntil: "domcontentloaded",
        }),
        labPage.goto("/record/medical-records", {
          waitUntil: "domcontentloaded",
        }),
        cashierPage.goto("/record/billing", {
          waitUntil: "domcontentloaded",
        }),
        adminPage.goto("/record/billing", {
          waitUntil: "domcontentloaded",
        }),
      ]);

      expect(doctorRes?.status()).toBeLessThan(400);
      expect(labRes?.status()).toBeLessThan(400);
      expect(cashierRes?.status()).toBeLessThan(400);
      expect(adminRes?.status()).toBeLessThan(400);

      const doctorsApiRes = await doctorContext.request.get("/api/doctors");
      expect(doctorsApiRes.status()).toBe(200);
      const doctorsPayload = await doctorsApiRes.json();
      expect(JSON.stringify(doctorsPayload)).toContain("Cardiologist");

      const origin = new URL(cashierPage.url()).origin;
      const checkoutRes = await cashierContext.request.post(
        "/api/payments/createCheckoutSession",
        {
          data: {
            amount: 50000,
            paymentMethod: "gcash",
            description: `${E2E_MARKER} Consultation Fee`,
            referenceNumber: "E2E-REF-001",
            successUrl: `${origin}/payment/success?payment_id=e2e`,
            cancelUrl: `${origin}/payment/failed?payment_id=e2e`,
            billing: {
              name: "E2E Patient",
              email: "e2e.patient+clerk_test@example.com",
              phone: "+639171000004",
            },
          },
        }
      );

      expect(checkoutRes.status()).toBe(200);
      const checkoutJson = (await checkoutRes.json()) as {
        body?: {
          data?: {
            id?: string;
            attributes?: { checkout_url?: string };
          };
        };
      };
      expect(checkoutJson.body?.data?.id).toBe("cs_e2e_mock");
      const mockCheckoutUrl = checkoutJson.body?.data?.attributes?.checkout_url;
      expect(mockCheckoutUrl).toContain("/payment/success");
      expect(mockCheckoutUrl).toContain("mock=e2e");

      const successRes = await cashierPage.goto(mockCheckoutUrl!, {
        waitUntil: "domcontentloaded",
      });
      expect(successRes?.status()).toBeLessThan(400);

      doctorHealth.assertHealthy("doctor referral management");
      labHealth.assertHealthy("lab technician medical records");
      cashierHealth.assertHealthy("cashier billing & mock checkout");
      adminHealth.assertHealthy("admin billing overview");
    } finally {
      await Promise.all([
        doctorContext.close(),
        labContext.close(),
        cashierContext.close(),
        adminContext.close(),
      ]);
    }
  });
});
