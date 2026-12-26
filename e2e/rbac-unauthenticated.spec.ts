import { expect, test } from "@playwright/test";
import { attachRuntimeHealthMonitor } from "./helpers/runtime-health";

const PROTECTED_ROUTES = [
  "/admin",
  "/system-settings",
  "/doctor",
  "/doctor/referral-management",
  "/nurse",
  "/patient",
  "/patient/registration",
  "/record/users",
  "/record/doctors",
  "/record/staffs",
  "/record/patients",
  "/record/appointments",
  "/record/medical-records",
  "/record/billing",
  "/record/billing/patient",
  "/payment/success",
];

test.describe("Layer 1 — Unauthenticated RBAC Guard", () => {
  test("public home page renders cleanly without runtime errors", async ({
    page,
  }) => {
    const health = attachRuntimeHealthMonitor(page);
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });

    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByText(/Project Hygieia/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Sign in/i }).first()).toBeVisible();
    health.assertHealthy("unauthenticated /");
  });

  for (const route of PROTECTED_ROUTES) {
    test(`redirects unauthenticated visitor from ${route} to /sign-in`, async ({
      page,
    }) => {
      const health = attachRuntimeHealthMonitor(page);
      await page.goto(route, { waitUntil: "domcontentloaded" });

      await expect(page).toHaveURL(/\/sign-in/);
      health.assertHealthy(`unauthenticated ${route}`);
    });
  }
});
