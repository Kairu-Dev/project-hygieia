import { expect, test } from "@playwright/test";
import { getAuthStatePath } from "../helpers/personas";
import {
  assertNoHorizontalOverflow,
  attachRuntimeHealthMonitor,
  E2E_VIEWPORTS,
} from "../helpers/runtime-health";

test.describe("Layer 2 — Admin Portal & Management Smokes", () => {
  test.use({ storageState: getAuthStatePath("admin") });

  const adminRoutes = [
    "/admin",
    "/system-settings",
    "/record/users",
    "/record/doctors",
    "/record/staffs",
  ];

  for (const vp of E2E_VIEWPORTS) {
    test(`admin routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of adminRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `admin ${vp.name} ${route}`);
        health.assertHealthy(`admin ${vp.name} ${route}`);
      }
    });
  }
});

test.describe("Layer 2 — Doctor Portal Smokes", () => {
  test.use({ storageState: getAuthStatePath("doctor") });

  const doctorRoutes = ["/doctor", "/doctor/referral-management", "/record/patients"];

  for (const vp of E2E_VIEWPORTS) {
    test(`doctor routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of doctorRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `doctor ${vp.name} ${route}`);
        health.assertHealthy(`doctor ${vp.name} ${route}`);
      }
    });
  }
});

test.describe("Layer 2 — Nurse Portal Smokes", () => {
  test.use({ storageState: getAuthStatePath("nurse") });

  const nurseRoutes = ["/nurse", "/record/patients"];

  for (const vp of E2E_VIEWPORTS) {
    test(`nurse routes render cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const health = attachRuntimeHealthMonitor(page);

      for (const route of nurseRoutes) {
        health.reset();
        const res = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("body")).not.toBeEmpty();
        await assertNoHorizontalOverflow(page, `nurse ${vp.name} ${route}`);
        health.assertHealthy(`nurse ${vp.name} ${route}`);
      }
    });
  }
});
