import "../helpers/load-env";
import { randomBytes } from "node:crypto";
import { createClerkClient } from "@clerk/nextjs/server";
import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { AppointmentStatus, Gender, JOBTYPE, PriorityLevel, Role, Status } from "@prisma/client";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { cleanupE2ERecords } from "../../scripts/seed-e2e-personas";
import {
  assertSafeE2EEnvironment,
  E2E_MARKER,
  E2E_PERSONAS,
  getAuthStatePath,
} from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

function createStrongE2EPassword(): string {
  return `Hyg!${randomBytes(6).toString("hex")}Aa9#`;
}

function getClerkClient() {
  return createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY!,
    publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!,
  });
}

test.describe("Layer 3 — Remaining UI Mutations (Onboarding, Keywords, Cancel, Directory Delete)", () => {
  const runSuffix = `${Date.now()}${randomBytes(2).toString("hex")}`;
  const shortTag = runSuffix.slice(-6);

  test.beforeAll(async () => {
    assertSafeE2EEnvironment();
    await clerkSetup();
  });

  test.afterAll(async () => {
    await cleanupE2ERecords();
  });

  test("brand-new un-onboarded patient redirects to /patient/registration, completes onboarding, and lands on /patient", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const clerkClient = getClerkClient();
    const onboardEmail = `e2e.tmp.onboard.${runSuffix}+clerk_test@example.com`;
    const onboardFirst = `E2EOnboard${shortTag}`;
    const onboardLast = "NewPatient";

    const createdUser = await clerkClient.users.createUser({
      emailAddress: [onboardEmail],
      password: createStrongE2EPassword(),
      firstName: onboardFirst,
      lastName: onboardLast,
      publicMetadata: { role: "patient" },
      skipPasswordChecks: false,
    });

    const context = await browser.newContext();
    const page = await context.newPage();
    const health = attachRuntimeHealthMonitor(page);

    try {
      await setupClerkTestingToken({ page });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await clerk.signIn({ page, emailAddress: onboardEmail });

      await page.goto("/patient", { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/patient\/registration/, {
        timeout: 20_000,
      });

      await expect(page.locator('input[name="first_name"]')).toHaveValue(
        onboardFirst,
        { timeout: 15_000 }
      );
      await expect(page.locator('input[name="email"]')).toHaveValue(
        onboardEmail
      );

      const phoneInputs = page.locator('.input-phone input[type="tel"]');
      await phoneInputs.nth(0).fill("+639175559900");
      await page.locator('input[name="date_of_birth"]').fill("1996-04-18");

      await page
        .locator('button[role="combobox"]', { hasText: /Select gender/i })
        .click();
      await page.getByRole("option", { name: /^Female$/i }).click();

      await page
        .locator('button[role="combobox"]', {
          hasText: /Select marital status/i,
        })
        .click();
      await page.getByRole("option", { name: /^Single$/i }).click();

      await page
        .locator('input[name="address"]')
        .fill("77 Hygieia Onboarding Ave, Makati");
      await page
        .locator('input[name="emergency_contact_name"]')
        .fill("Elena Cruz");
      await phoneInputs.nth(1).fill("+639175559901");

      await page
        .locator('button[role="combobox"]', {
          hasText: /Select relationship/i,
        })
        .click();
      await page.getByRole("option", { name: /^Mother$/i }).click();

      await page.locator('input[name="blood_group"]').fill("O+");
      await page.locator('input[name="allergies"]').fill("None");
      await page.locator('input[name="medical_conditions"]').fill("None");
      await page.locator('input[name="medical_history"]').fill("None");
      await page.locator('input[name="insurance_provider"]').fill("PhilHealth");
      await page
        .locator('input[name="insurance_number"]')
        .fill(`PH-${shortTag}`);

      await page.locator("#privacy_consent").click();
      await page.locator("#service_consent").click();
      await page.locator("#medical_consent").click();

      await page.getByRole("button", { name: /^Submit$/i }).click();

      await expect(
        page.getByText(/Patient created successfully/i)
      ).toBeVisible({ timeout: 25_000 });
      await expect(page).toHaveURL(/\/patient(?:\?|$)/, { timeout: 25_000 });

      const persisted = await db.patient.findUnique({
        where: { id: createdUser.id },
      });
      expect(persisted).not.toBeNull();
      expect(persisted?.first_name).toBe(onboardFirst);
      expect(persisted?.email).toBe(onboardEmail);
      expect(persisted?.gender).toBe(Gender.FEMALE);
      expect(persisted?.privacy_consent).toBe(true);
      expect(persisted?.service_consent).toBe(true);
      expect(persisted?.medical_consent).toBe(true);

      health.assertHealthy("first-time patient onboarding");
    } finally {
      await context.close();
    }
  });

  test("admin manages triage keyword groups, keywords, and advanced analysis settings on /system-settings?cat=keywords", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const originalSettings = await db.advancedSettings.findUnique({
      where: { id: "global" },
    });

    const groupName = `${E2E_MARKER} Triage Group ${shortTag}`;
    const kwInitial = `e2e_symptom_${shortTag}`;
    const kwUpdated = `e2e_symptom_v2_${shortTag}`;

    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const adminPage = await adminContext.newPage();
    const adminHealth = attachRuntimeHealthMonitor(adminPage);

    try {
      const res = await adminPage.goto("/system-settings?cat=keywords", {
        waitUntil: "domcontentloaded",
      });
      expect(res?.status()).toBeLessThan(400);
      await expect(
        adminPage.getByRole("heading", { name: /Keyword Management/i })
      ).toBeVisible({ timeout: 15_000 });

      await adminPage.getByRole("button", { name: /Add Group/i }).click();
      const groupDialog = adminPage.getByRole("dialog");
      await expect(groupDialog).toBeVisible();

      await groupDialog.locator("#name").fill(groupName);
      await groupDialog
        .locator('button[role="combobox"]', { hasText: /Select department/i })
        .click();
      await adminPage.getByRole("option", { name: /^Cardiology$/i }).click();
      await groupDialog
        .locator("#description")
        .fill(`${E2E_MARKER} automated keyword group`);
      await groupDialog.getByRole("button", { name: /Create Group/i }).click();

      await expect(
        adminPage.getByText(/Keyword group created successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(groupDialog).toBeHidden({ timeout: 10_000 });

      const createdGroup = await db.keywordGroup.findUnique({
        where: { name: groupName },
      });
      expect(createdGroup).not.toBeNull();

      await adminPage
        .getByPlaceholder(/Search groups, departments, or keywords/i)
        .fill(groupName);

      const groupCard = adminPage
        .locator("div.rounded-xl, div.rounded-lg, [class*='card']")
        .filter({ hasText: groupName })
        .filter({ has: adminPage.getByRole("button", { name: /Keywords \(0\)/i }) })
        .first();
      await expect(groupCard).toBeVisible({ timeout: 10_000 });

      await groupCard.getByRole("button", { name: /Keywords \(0\)/i }).click();
      const manageDialog = adminPage.getByRole("dialog", {
        name: new RegExp(`Manage Keywords`, "i"),
      });
      await expect(manageDialog).toBeVisible();

      await manageDialog.getByRole("button", { name: /Add Keyword/i }).first().click();
      const addKwDialog = adminPage.getByRole("dialog", {
        name: /Add New Keyword/i,
      });
      await expect(addKwDialog).toBeVisible();
      await addKwDialog.locator("#keyword").fill(kwInitial);
      await addKwDialog.locator("#partial").click();
      await addKwDialog.getByRole("button", { name: /^Add Keyword$/i }).click();

      await expect(
        adminPage.getByText(/Keyword added successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const addedKw = await db.keyword.findFirst({
        where: { groupId: createdGroup!.id, text: kwInitial },
      });
      expect(addedKw).not.toBeNull();
      expect(addedKw?.isPartialMatch).toBe(true);

      await manageDialog
        .getByRole("button", { name: `Edit ${kwInitial}` })
        .click();
      const editKwDialog = adminPage.getByRole("dialog", {
        name: /Edit Keyword/i,
      });
      await expect(editKwDialog).toBeVisible();
      await editKwDialog.locator("#keyword").fill(kwUpdated);
      await editKwDialog
        .getByRole("button", { name: /Update Keyword/i })
        .click();

      await expect(
        adminPage.getByText(/Keyword updated successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const updatedKw = await db.keyword.findUnique({
        where: { id: addedKw!.id },
      });
      expect(updatedKw?.text).toBe(kwUpdated);

      await manageDialog
        .getByRole("button", { name: `Delete ${kwUpdated}` })
        .click();
      const deleteKwAlert = adminPage.getByRole("alertdialog");
      await expect(deleteKwAlert).toBeVisible();
      await deleteKwAlert.getByRole("button", { name: /^Delete$/i }).click();

      await expect(
        adminPage.getByText(/Keyword deleted successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      expect(
        await db.keyword.findUnique({ where: { id: addedKw!.id } })
      ).toBeNull();

      await adminPage.keyboard.press("Escape");
      await expect(manageDialog).toBeHidden({ timeout: 10_000 });

      await adminPage.getByRole("button", { name: /^Settings$/i }).click();
      const settingsDialog = adminPage.getByRole("dialog", {
        name: /Advanced Analysis Settings/i,
      });
      await expect(settingsDialog).toBeVisible();

      const partialSwitch = settingsDialog.locator('button[role="switch"]').first();
      const beforeChecked =
        (await partialSwitch.getAttribute("aria-checked")) === "true";
      await partialSwitch.click();
      await expect(
        adminPage.getByText(/Settings saved automatically/i)
      ).toBeVisible({ timeout: 10_000 });

      const toggledSettings = await db.advancedSettings.findUnique({
        where: { id: "global" },
      });
      expect(toggledSettings?.showPartialMatches).toBe(!beforeChecked);

      await adminPage.keyboard.press("Escape");
      await expect(settingsDialog).toBeHidden({ timeout: 10_000 });

      await adminPage
        .getByRole("button", { name: `Delete ${groupName}` })
        .click();
      const deleteGroupAlert = adminPage.getByRole("alertdialog");
      await expect(deleteGroupAlert).toBeVisible();
      await deleteGroupAlert
        .getByRole("button", { name: /Delete Group/i })
        .click();

      await expect(
        adminPage.getByText(/Group deleted successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      expect(
        await db.keywordGroup.findUnique({ where: { name: groupName } })
      ).toBeNull();

      adminHealth.assertHealthy("admin triage keyword and settings management");
    } finally {
      await adminContext.close();
      if (originalSettings) {
        await db.advancedSettings.update({
          where: { id: "global" },
          data: {
            sensitivityLevel: originalSettings.sensitivityLevel,
            showPartialMatches: originalSettings.showPartialMatches,
            enableSymptomCombinations:
              originalSettings.enableSymptomCombinations,
            urgentThreshold: originalSettings.urgentThreshold,
            emergencyThreshold: originalSettings.emergencyThreshold,
          },
        });
      }
    }
  });

  test("patient self-cancels a PENDING appointment and doctor cancels a SCHEDULED appointment via UI", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const patientEmail = E2E_PERSONAS.find((p) => p.role === "patient")!.email;
    const doctorEmail = E2E_PERSONAS.find((p) => p.role === "doctor")!.email;
    const [patientRecord, doctorRecord] = await Promise.all([
      db.patient.findUnique({ where: { email: patientEmail } }),
      db.doctor.findUnique({ where: { email: doctorEmail } }),
    ]);
    expect(patientRecord).not.toBeNull();
    expect(doctorRecord).not.toBeNull();

    const baseDate = new Date();
    baseDate.setUTCDate(baseDate.getUTCDate() + 25);
    baseDate.setUTCHours(0, 0, 0, 0);

    const patientPendingAppt = await db.appointment.create({
      data: {
        patient_id: patientRecord!.id,
        doctor_id: doctorRecord!.id,
        appointment_date: baseDate,
        time: "14:00",
        type: "General Consultation",
        status: AppointmentStatus.PENDING,
        note: `${E2E_MARKER} patient-self-cancel-${shortTag}`,
        priority_level: PriorityLevel.NORMAL,
        priority_score: 10,
      },
    });

    const doctorDate = new Date(baseDate);
    doctorDate.setUTCDate(doctorDate.getUTCDate() + 1);

    const doctorScheduledAppt = await db.appointment.create({
      data: {
        patient_id: patientRecord!.id,
        doctor_id: doctorRecord!.id,
        appointment_date: doctorDate,
        time: "15:00",
        type: "Follow-up",
        status: AppointmentStatus.SCHEDULED,
        note: `${E2E_MARKER} doctor-cancel-${shortTag}`,
        priority_level: PriorityLevel.URGENT,
        priority_score: 50,
      },
    });

    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const doctorContext = await browser.newContext({
      storageState: getAuthStatePath("doctor"),
    });
    const patientPage = await patientContext.newPage();
    const doctorPage = await doctorContext.newPage();
    const patientHealth = attachRuntimeHealthMonitor(patientPage);
    const doctorHealth = attachRuntimeHealthMonitor(doctorPage);

    try {
      const pRes = await patientPage.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });
      expect(pRes?.status()).toBeLessThan(400);

      const pendingRow = patientPage
        .locator("tbody tr")
        .filter({ hasText: "14:00" })
        .first();
      await expect(pendingRow).toBeVisible({ timeout: 15_000 });

      await pendingRow
        .getByRole("button", { name: /Appointment actions/i })
        .click();
      await patientPage.getByRole("button", { name: /^Cancel$/i }).click();

      const cancelDialog = patientPage.getByRole("dialog", {
        name: /Appointment Cancellation/i,
      });
      await expect(cancelDialog).toBeVisible();

      await cancelDialog.getByRole("button", { name: /Yes, Cancel/i }).click();
      await expect(
        patientPage.getByText(/Please provide a reason for cancellation/i)
      ).toBeVisible({ timeout: 10_000 });

      const patientCancelReason = `${E2E_MARKER} Patient schedule conflict ${shortTag}`;
      await cancelDialog
        .getByPlaceholder(/Cancellation reason/i)
        .fill(patientCancelReason);
      await cancelDialog.getByRole("button", { name: /Yes, Cancel/i }).click();

      await expect(
        patientPage.getByText(/Appointment cancelled successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(cancelDialog).toBeHidden({ timeout: 10_000 });

      const updatedPatientAppt = await db.appointment.findUnique({
        where: { id: patientPendingAppt.id },
      });
      expect(updatedPatientAppt?.status).toBe(AppointmentStatus.CANCELLED);
      expect(updatedPatientAppt?.reason).toBe(patientCancelReason);

      patientHealth.assertHealthy("patient self-cancellation of pending appointment");

      const dRes = await doctorPage.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });
      expect(dRes?.status()).toBeLessThan(400);

      const scheduledRow = doctorPage
        .locator("tbody tr")
        .filter({ hasText: "15:00" })
        .first();
      await expect(scheduledRow).toBeVisible({ timeout: 15_000 });

      await scheduledRow.getByRole("button", { name: /^View$/i }).click();
      const viewDialog = doctorPage.getByRole("dialog");
      await expect(viewDialog).toBeVisible();

      await viewDialog.getByRole("button", { name: /^Cancel$/i }).click();
      const doctorCancelReason = `${E2E_MARKER} Physician clinical reschedule ${shortTag}`;
      await viewDialog
        .getByPlaceholder(/Enter cancellation reason/i)
        .fill(doctorCancelReason);
      await viewDialog.getByRole("button", { name: /^Confirm$/i }).click();

      await expect(
        doctorPage.getByText(/Appointment cancelled successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const updatedDoctorAppt = await db.appointment.findUnique({
        where: { id: doctorScheduledAppt.id },
      });
      expect(updatedDoctorAppt?.status).toBe(AppointmentStatus.CANCELLED);
      expect(updatedDoctorAppt?.reason).toBe(doctorCancelReason);

      doctorHealth.assertHealthy("doctor cancellation of scheduled appointment");
    } finally {
      await Promise.all([patientContext.close(), doctorContext.close()]);
    }
  });

  test("admin deletes Doctor, Staff, and Patient records via directory UI and removes Prisma + Clerk accounts", async ({
    browser,
  }) => {
    test.setTimeout(150_000);

    const clerkClient = getClerkClient();

    const delDocEmail = `e2e.tmp.deldoc.${runSuffix}+clerk_test@example.com`;
    const delDocName = `E2E DelDoc ${shortTag}`;
    const delStaffEmail = `e2e.tmp.delstaff.${runSuffix}+clerk_test@example.com`;
    const delStaffName = `E2E DelStaff ${shortTag}`;
    const delPatEmail = `e2e.tmp.delpat.${runSuffix}+clerk_test@example.com`;
    const delPatFirst = `E2EDelPat${shortTag}`;
    const delPatLast = "Directory";

    const [clerkDoc, clerkStaff, clerkPat] = await Promise.all([
      clerkClient.users.createUser({
        emailAddress: [delDocEmail],
        password: createStrongE2EPassword(),
        firstName: delDocName,
        lastName: "MD",
        publicMetadata: { role: "doctor" },
      }),
      clerkClient.users.createUser({
        emailAddress: [delStaffEmail],
        password: createStrongE2EPassword(),
        firstName: delStaffName,
        lastName: "RN",
        publicMetadata: { role: "nurse" },
      }),
      clerkClient.users.createUser({
        emailAddress: [delPatEmail],
        password: createStrongE2EPassword(),
        firstName: delPatFirst,
        lastName: delPatLast,
        publicMetadata: { role: "patient" },
      }),
    ]);

    await db.doctor.create({
      data: {
        id: clerkDoc.id,
        email: delDocEmail,
        name: delDocName,
        specialization: "cardiologist",
        department: "Cardiovascular",
        license_number: `E2E-DEL-DOC-${shortTag}`,
        phone: "+639175558801",
        address: "Delete Test Wing A",
        type: JOBTYPE.FULL,
        working_days: {
          create: {
            day: "Monday",
            start_time: "09:00",
            close_time: "17:00",
          },
        },
      },
    });

    await db.staff.create({
      data: {
        id: clerkStaff.id,
        email: delStaffEmail,
        name: delStaffName,
        phone: "+639175558802",
        address: "Delete Test Wing B",
        department: "Cardiology",
        license_number: `E2E-DEL-RN-${shortTag}`,
        role: Role.NURSE,
        status: Status.ACTIVE,
      },
    });

    await db.patient.create({
      data: {
        id: clerkPat.id,
        email: delPatEmail,
        first_name: delPatFirst,
        last_name: delPatLast,
        date_of_birth: new Date("1994-03-12T00:00:00.000Z"),
        gender: Gender.MALE,
        phone: "+639175558803",
        marital_status: "single",
        address: "Delete Test Wing C",
        emergency_contact_name: "Contact Person",
        emergency_contact_number: "+639175558804",
        relation: "mother",
        privacy_consent: true,
        service_consent: true,
        medical_consent: true,
      },
    });

    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const adminPage = await adminContext.newPage();
    const adminHealth = attachRuntimeHealthMonitor(adminPage);

    try {
      const docRes = await adminPage.goto(
        `/record/doctors?q=${encodeURIComponent(delDocName)}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(docRes?.status()).toBeLessThan(400);
      const docRow = adminPage
        .locator("tbody tr")
        .filter({ hasText: delDocName })
        .first();
      await expect(docRow).toBeVisible({ timeout: 15_000 });
      await docRow.getByRole("button", { name: /Delete record/i }).click();
      await adminPage
        .getByRole("dialog", { name: /Delete Confirmation/i })
        .getByRole("button", { name: /Yes, Delete/i })
        .click();
      await expect(
        adminPage.getByText(/Record deleted successfully/i)
      ).toBeVisible({ timeout: 20_000 });
      await expect(docRow).toBeHidden({ timeout: 15_000 });

      const staffRes = await adminPage.goto(
        `/record/staffs?q=${encodeURIComponent(delStaffName)}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(staffRes?.status()).toBeLessThan(400);
      const staffRow = adminPage
        .locator("tbody tr")
        .filter({ hasText: delStaffName })
        .first();
      await expect(staffRow).toBeVisible({ timeout: 15_000 });
      await staffRow.getByRole("button", { name: /Delete record/i }).click();
      await adminPage
        .getByRole("dialog", { name: /Delete Confirmation/i })
        .getByRole("button", { name: /Yes, Delete/i })
        .click();
      await expect(
        adminPage.getByText(/Record deleted successfully/i)
      ).toBeVisible({ timeout: 20_000 });
      await expect(staffRow).toBeHidden({ timeout: 15_000 });

      const patRes = await adminPage.goto(
        `/record/patients?q=${encodeURIComponent(delPatFirst)}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(patRes?.status()).toBeLessThan(400);
      const patRow = adminPage
        .locator("tbody tr")
        .filter({ hasText: delPatFirst })
        .first();
      await expect(patRow).toBeVisible({ timeout: 15_000 });
      await patRow.getByRole("button", { name: /More actions/i }).click();
      await adminPage.getByRole("button", { name: /Delete record/i }).click();
      await adminPage
        .getByRole("dialog", { name: /Delete Confirmation/i })
        .getByRole("button", { name: /Yes, Delete/i })
        .click();
      await expect(
        adminPage.getByText(/Record deleted successfully/i)
      ).toBeVisible({ timeout: 20_000 });
      await expect(patRow).toBeHidden({ timeout: 15_000 });

      const [remDoc, remDays, remStaff, remPat, remClerk] = await Promise.all([
        db.doctor.findUnique({ where: { id: clerkDoc.id } }),
        db.workingDays.findMany({ where: { doctor_id: clerkDoc.id } }),
        db.staff.findUnique({ where: { id: clerkStaff.id } }),
        db.patient.findUnique({ where: { id: clerkPat.id } }),
        clerkClient.users.getUserList({
          emailAddress: [delDocEmail, delStaffEmail, delPatEmail],
          limit: 10,
        }),
      ]);

      expect(remDoc).toBeNull();
      expect(remDays).toHaveLength(0);
      expect(remStaff).toBeNull();
      expect(remPat).toBeNull();
      expect(remClerk.data).toHaveLength(0);

      adminHealth.assertHealthy("admin UI directory delete for doctor, staff, and patient");
    } finally {
      await adminContext.close();
    }
  });
});
