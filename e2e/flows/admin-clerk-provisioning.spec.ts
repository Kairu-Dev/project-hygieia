import "../helpers/load-env";
import { randomBytes } from "node:crypto";
import { createClerkClient } from "@clerk/nextjs/server";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { cleanupE2ERecords } from "../../scripts/seed-e2e-personas";
import { assertSafeE2EEnvironment, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

function createStrongE2EPassword(): string {
  return `Hyg!${randomBytes(6).toString("hex")}Aa9#`;
}

test.describe("Layer 3 — Admin UI Clerk Provisioning (Doctor & Staff)", () => {
  const runSuffix = `${Date.now()}${randomBytes(2).toString("hex")}`;
  const shortTag = runSuffix.slice(-6);

  const doctorName = `E2E ProvDoc ${shortTag}`;
  const doctorEmail = `e2e.tmp.doc.${runSuffix}+clerk_test@example.com`;
  const doctorPassword = createStrongE2EPassword();

  const staffName = `E2E ProvNurse ${shortTag}`;
  const staffEmail = `e2e.tmp.staff.${runSuffix}+clerk_test@example.com`;
  const staffPassword = createStrongE2EPassword();

  test.beforeAll(() => {
    assertSafeE2EEnvironment();
  });

  test.afterAll(async () => {
    await cleanupE2ERecords();
  });

  test("admin provisions synthetic doctor and staff accounts via UI, persists to Prisma + Clerk, and cleans up deterministically", async ({
    browser,
  }) => {
    test.setTimeout(150_000);

    const clerk = createClerkClient({
      secretKey: process.env.CLERK_SECRET_KEY!,
      publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!,
    });

    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const adminPage = await adminContext.newPage();
    const adminHealth = attachRuntimeHealthMonitor(adminPage);

    let createdDoctorId = "";
    let createdStaffId = "";

    try {
      const doctorsRes = await adminPage.goto("/record/doctors", {
        waitUntil: "domcontentloaded",
      });
      expect(doctorsRes?.status()).toBeLessThan(400);

      await adminPage.getByRole("button", { name: /Add Doctor/i }).click();
      const doctorSheet = adminPage.getByRole("dialog");
      await expect(doctorSheet).toBeVisible();

      await doctorSheet.locator('input[name="name"]').fill(doctorName);

      await doctorSheet.getByRole("combobox").first().click();
      await adminPage
        .getByRole("option", { name: /^Cardiologist$/i })
        .first()
        .click();
      await expect(doctorSheet.locator('input[name="department"]')).toHaveValue(
        "Cardiovascular",
        { timeout: 10_000 }
      );

      await doctorSheet
        .locator('input[name="license_number"]')
        .fill(`E2E-PRC-${shortTag}`);
      await doctorSheet.locator('input[name="email"]').fill(doctorEmail);
      await doctorSheet
        .locator('.input-phone input[type="tel"]')
        .fill("+639175551234");
      await doctorSheet
        .locator('input[name="address"]')
        .fill("101 Hygieia Clinical Wing, Taguig");
      await doctorSheet.locator('input[name="password"]').fill(doctorPassword);

      const mondaySwitch = doctorSheet.locator('button[role="switch"]#monday');
      await mondaySwitch.scrollIntoViewIfNeeded();
      await mondaySwitch.click();
      await expect(mondaySwitch).toHaveAttribute("aria-checked", "true");

      await doctorSheet.getByRole("button", { name: /^Submit$/i }).click();

      await expect(
        adminPage.getByText(/Doctor added successfully!/i)
      ).toBeVisible({ timeout: 25_000 });
      await expect(
        adminPage.getByText(/Welcome email sent to doctor successfully!/i)
      ).toBeVisible({ timeout: 15_000 });

      await adminPage.keyboard.press("Escape");
      await expect(doctorSheet).toBeHidden({ timeout: 10_000 });

      const createdDoctor = await db.doctor.findUnique({
        where: { email: doctorEmail },
      });
      expect(createdDoctor).not.toBeNull();
      createdDoctorId = createdDoctor!.id;
      expect(createdDoctor!.name).toBe(doctorName);
      expect(createdDoctor!.specialization).toBe("cardiologist");
      expect(createdDoctor!.department).toBe("Cardiovascular");

      const workingDays = await db.workingDays.findMany({
        where: { doctor_id: createdDoctorId },
      });
      expect(workingDays.some((w) => w.day.toLowerCase() === "monday")).toBe(
        true
      );

      const clerkDoctor = await clerk.users.getUser(createdDoctorId);
      expect(
        clerkDoctor.emailAddresses.some((e) => e.emailAddress === doctorEmail)
      ).toBe(true);
      expect(clerkDoctor.publicMetadata?.role).toBe("doctor");

      const doctorSearchRes = await adminPage.goto(
        `/record/doctors?q=${encodeURIComponent(doctorName)}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(doctorSearchRes?.status()).toBeLessThan(400);
      await expect(adminPage.getByText(doctorName).first()).toBeVisible({
        timeout: 15_000,
      });

      const staffsRes = await adminPage.goto("/record/staffs", {
        waitUntil: "domcontentloaded",
      });
      expect(staffsRes?.status()).toBeLessThan(400);

      await adminPage.getByRole("button", { name: /Add New Staff/i }).click();
      const staffDialog = adminPage.getByRole("dialog");
      await expect(staffDialog).toBeVisible();

      await staffDialog.locator('input[name="name"]').fill(staffName);
      await staffDialog.locator('input[name="email"]').fill(staffEmail);
      await staffDialog
        .locator('.input-phone input[type="tel"]')
        .fill("+639175554321");
      await staffDialog
        .locator('input[name="address"]')
        .fill("202 Hygieia Nursing Wing, Taguig");

      const deptTrigger = staffDialog.locator('button[role="combobox"]').first();
      await deptTrigger.scrollIntoViewIfNeeded();
      await deptTrigger.click();
      await adminPage
        .getByRole("option", { name: /^Cardiology$/i })
        .first()
        .click();

      await staffDialog
        .locator('input[name="license_number"]')
        .fill(`E2E-RN-${shortTag}`);
      await staffDialog.locator('input[name="password"]').fill(staffPassword);

      await staffDialog
        .getByRole("button", { name: /Add Staff Member/i })
        .click();

      await expect(
        adminPage.getByText(/Staff added successfully!/i)
      ).toBeVisible({ timeout: 25_000 });
      await expect(staffDialog).toBeHidden({ timeout: 10_000 });

      const createdStaff = await db.staff.findUnique({
        where: { email: staffEmail },
      });
      expect(createdStaff).not.toBeNull();
      createdStaffId = createdStaff!.id;
      expect(createdStaff!.name).toBe(staffName);
      expect(createdStaff!.role).toBe("NURSE");
      expect(createdStaff!.status).toBe("ACTIVE");

      const clerkStaff = await clerk.users.getUser(createdStaffId);
      expect(
        clerkStaff.emailAddresses.some((e) => e.emailAddress === staffEmail)
      ).toBe(true);
      expect(clerkStaff.publicMetadata?.role).toBe("nurse");

      const staffSearchRes = await adminPage.goto(
        `/record/staffs?q=${encodeURIComponent(staffName)}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(staffSearchRes?.status()).toBeLessThan(400);
      await expect(adminPage.getByText(staffName).first()).toBeVisible({
        timeout: 15_000,
      });

      adminHealth.assertHealthy("admin UI Clerk doctor and staff provisioning");
    } finally {
      await adminContext.close();
    }

    await cleanupE2ERecords();

    const [remainingDoc, remainingDays, remainingStaff, remainingClerk] =
      await Promise.all([
        db.doctor.findUnique({ where: { email: doctorEmail } }),
        db.workingDays.findMany({ where: { doctor_id: createdDoctorId } }),
        db.staff.findUnique({ where: { email: staffEmail } }),
        clerk.users.getUserList({
          emailAddress: [doctorEmail, staffEmail],
          limit: 10,
        }),
      ]);

    expect(remainingDoc).toBeNull();
    expect(remainingDays).toHaveLength(0);
    expect(remainingStaff).toBeNull();
    expect(remainingClerk.data).toHaveLength(0);
  });
});
