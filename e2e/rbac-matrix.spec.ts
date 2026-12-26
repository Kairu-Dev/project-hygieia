import { expect, test } from "@playwright/test";
import { getRoleHomePath } from "../lib/routes";
import { getAuthStatePath, type E2ERole } from "./helpers/personas";
import { attachRuntimeHealthMonitor } from "./helpers/runtime-health";

type RoleMatrixEntry = {
  role: E2ERole;
  permitted: string[];
  restricted: string[];
};

const ROLE_MATRIX: RoleMatrixEntry[] = [
  {
    role: "admin",
    permitted: [
      "/admin",
      "/system-settings",
      "/nurse",
      "/record/users",
      "/record/doctors",
      "/record/staffs",
      "/record/patients",
      "/record/appointments",
      "/record/medical-records",
      "/record/billing",
      "/record/billing/patient",
    ],
    restricted: ["/doctor", "/doctor/referral-management", "/patient/registration"],
  },
  {
    role: "doctor",
    permitted: [
      "/doctor",
      "/doctor/referral-management",
      "/record/staffs",
      "/record/patients",
      "/record/appointments",
      "/record/medical-records",
    ],
    restricted: [
      "/admin",
      "/system-settings",
      "/nurse",
      "/record/users",
      "/record/doctors",
      "/record/billing",
      "/patient/registration",
    ],
  },
  {
    role: "nurse",
    permitted: [
      "/nurse",
      "/record/patients",
      "/record/appointments",
      "/record/medical-records",
    ],
    restricted: [
      "/admin",
      "/system-settings",
      "/doctor",
      "/record/users",
      "/record/doctors",
      "/record/staffs",
      "/record/billing",
      "/patient/registration",
    ],
  },
  {
    role: "patient",
    permitted: [
      "/patient",
      "/record/appointments",
      "/record/billing/patient",
    ],
    restricted: [
      "/admin",
      "/system-settings",
      "/doctor",
      "/nurse",
      "/record/users",
      "/record/doctors",
      "/record/staffs",
      "/record/patients",
      "/record/medical-records",
      "/record/billing",
    ],
  },
  {
    role: "lab_technician",
    permitted: ["/record/medical-records", "/record/appointments"],
    restricted: [
      "/admin",
      "/system-settings",
      "/doctor",
      "/nurse",
      "/patient",
      "/record/users",
      "/record/doctors",
      "/record/billing",
    ],
  },
  {
    role: "cashier",
    permitted: [
      "/record/billing",
      "/record/billing/patient",
      "/record/appointments",
    ],
    restricted: [
      "/admin",
      "/system-settings",
      "/doctor",
      "/nurse",
      "/patient",
      "/record/users",
      "/record/doctors",
      "/record/medical-records",
    ],
  },
];

for (const entry of ROLE_MATRIX) {
  test.describe(`Layer 1 — RBAC Matrix (${entry.role})`, () => {
    test.use({ storageState: getAuthStatePath(entry.role) });

    test(`root / redirects ${entry.role} to ${getRoleHomePath(entry.role)}`, async ({
      page,
    }) => {
      const health = attachRuntimeHealthMonitor(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const expectedHome = getRoleHomePath(entry.role);
      await expect(page).toHaveURL(new RegExp(`${expectedHome.replace(/\//g, "\\/")}(\\?.*)?$`));
      health.assertHealthy(`${entry.role} root redirect`);
    });

    test(`permitted routes render cleanly for ${entry.role}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      const health = attachRuntimeHealthMonitor(page);

      for (const route of entry.permitted) {
        health.reset();
        const response = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(
          response?.status(),
          `${entry.role} GET ${route} should succeed`
        ).toBeLessThan(400);
        await expect(page).not.toHaveURL(/\/sign-in/);
        await expect(page.locator("body")).toBeVisible();
        health.assertHealthy(`${entry.role} permitted ${route}`);
      }
    });

    test(`restricted routes redirect ${entry.role} to ${getRoleHomePath(entry.role)}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      const expectedHome = getRoleHomePath(entry.role);
      const expectedRegex = new RegExp(
        `${expectedHome.replace(/\//g, "\\/")}(\\?.*)?$`
      );

      const health = attachRuntimeHealthMonitor(page);

      for (const route of entry.restricted) {
        health.reset();
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await expect(
          page,
          `${entry.role} should be redirected from ${route} to ${expectedHome}`
        ).toHaveURL(expectedRegex);
        health.assertHealthy(`${entry.role} restricted ${route}`);
      }
    });
  });
}
