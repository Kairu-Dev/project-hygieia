import { expect, test } from "@playwright/test";
import { getAuthStatePath } from "../helpers/personas";
import {
  assertNoHorizontalOverflow,
  attachRuntimeHealthMonitor,
  E2E_VIEWPORTS,
} from "../helpers/runtime-health";

test.describe("Layer 2 — Patient Portal Smokes", () => {
  test.use({ storageState: getAuthStatePath("patient") });

  const patientRoutes = [
    "/patient",
    "/record/appointments",
    "/record/billing/patient",
  ];

  for (const vp of E2E_VIEWPORTS) {
    test(`patient routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of patientRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `patient ${vp.name} ${route}`);
        health.assertHealthy(`patient ${vp.name} ${route}`);
      }
    });
  }
});

test.describe("Layer 2 — Lab Technician Portal Smokes", () => {
  test.use({ storageState: getAuthStatePath("lab_technician") });

  const labRoutes = ["/record/medical-records", "/record/appointments"];

  for (const vp of E2E_VIEWPORTS) {
    test(`lab technician routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of labRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `lab_technician ${vp.name} ${route}`);
        health.assertHealthy(`lab_technician ${vp.name} ${route}`);
      }
    });
  }
});

test.describe("Layer 2 — Cashier Portal Smokes", () => {
  test.use({ storageState: getAuthStatePath("cashier") });

  const cashierRoutes = [
    "/record/billing",
    "/record/billing/patient",
    "/record/appointments",
  ];

  for (const vp of E2E_VIEWPORTS) {
    test(`cashier routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of cashierRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `cashier ${vp.name} ${route}`);
        health.assertHealthy(`cashier ${vp.name} ${route}`);
      }
    });
  }
});
