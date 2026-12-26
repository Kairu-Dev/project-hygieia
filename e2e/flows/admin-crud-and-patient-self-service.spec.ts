import "../helpers/load-env";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { E2E_MARKER, getAuthStatePath } from "../helpers/personas";
import {
  assertNoHorizontalOverflow,
  attachRuntimeHealthMonitor,
} from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

test.describe("Layer 3 — Admin CRUD, Patient Self-Service, Reviews & Shared UI Controls", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} SelfSvc-${runId}`;
  const serviceName = `${E2E_MARKER} Echo Stress Test ${runId}`;
  const reviewComment = `${runTag} Clear explanation and thorough follow-up plan.`;

  let patientId = "";
  let doctorId = "";
  let originalAllergies: string | null = null;
  let createdAppointmentId: number | null = null;

  test.beforeAll(async () => {
    const [patient, doctor] = await Promise.all([
      db.patient.findFirstOrThrow({
        where: { email: "e2e.patient+clerk_test@example.com" },
        select: { id: true, allergies: true },
      }),
      db.doctor.findFirstOrThrow({
        where: { email: "e2e.doctor+clerk_test@example.com" },
        select: { id: true },
      }),
    ]);

    patientId = patient.id;
    doctorId = doctor.id;
    originalAllergies = patient.allergies;

    const appointment = await db.appointment.create({
      data: {
        patient_id: patient.id,
        doctor_id: doctor.id,
        appointment_date: new Date(),
        time: "15:00",
        type: "General Consultation",
        status: "COMPLETED",
        note: `${runTag} Completed visit for review verification`,
      },
    });
    createdAppointmentId = appointment.id;
  });

  test.afterAll(async () => {
    if (patientId) {
      await db.patient.update({
        where: { id: patientId },
        data: { allergies: originalAllergies },
      });
    }
    await db.rating.deleteMany({
      where: { comment: { contains: runTag } },
    });
    if (createdAppointmentId) {
      await db.appointment.deleteMany({
        where: { id: createdAppointmentId },
      });
    }
    await db.services.deleteMany({
      where: { service_name: serviceName },
    });
  });

  test("admin manages services, validates doctor/staff forms, tests search/pagination & search-suggestions; patient updates profile, posts review & uses mobile nav", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    expect(createdAppointmentId).not.toBeNull();

    const adminContext = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const mobilePatientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
      viewport: { width: 390, height: 844 },
    });

    const adminPage = await adminContext.newPage();
    const patientPage = await patientContext.newPage();
    const mobilePatientPage = await mobilePatientContext.newPage();

    const adminHealth = attachRuntimeHealthMonitor(adminPage);
    const patientHealth = attachRuntimeHealthMonitor(patientPage);
    const mobileHealth = attachRuntimeHealthMonitor(mobilePatientPage);

    try {
      // 1. Admin creates and deletes an [E2E] service on /system-settings
      const settingsRes = await adminPage.goto("/system-settings", {
        waitUntil: "domcontentloaded",
      });
      expect(settingsRes?.status()).toBeLessThan(400);
      await expect(
        adminPage.getByRole("button", { name: /Add New Service/i })
      ).toBeVisible({ timeout: 15_000 });

      await adminPage.getByRole("button", { name: /Add New Service/i }).click();
      const serviceDialog = adminPage.getByRole("dialog");
      await expect(serviceDialog).toBeVisible();

      await serviceDialog.locator('input[name="service_name"]').fill(serviceName);
      await serviceDialog.locator('input[name="price"]').fill("1250");
      await serviceDialog
        .locator('textarea[name="description"]')
        .fill(`${runTag} Synthetic diagnostic service`);

      await serviceDialog.getByRole("button", { name: /^Submit$/i }).click();
      await expect(
        adminPage.getByText(/Service added successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(serviceDialog).toBeHidden({ timeout: 10_000 });

      const serviceRow = adminPage.locator("tr", { hasText: serviceName }).first();
      await expect(serviceRow).toBeVisible({ timeout: 15_000 });
      await expect(serviceRow.getByText("₱1250.00")).toBeVisible();

      // Delete the [E2E] service via ActionDialog
      await serviceRow.getByRole("button", { name: /Delete record/i }).click();
      const deleteDialog = adminPage.getByRole("dialog");
      await expect(deleteDialog).toBeVisible();
      await deleteDialog.getByRole("button", { name: /Yes, Delete/i }).click();
      await expect(
        adminPage.getByText(/Record deleted successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(deleteDialog).toBeHidden({ timeout: 10_000 });
      await expect(adminPage.locator("tr", { hasText: serviceName })).toHaveCount(0, {
        timeout: 15_000,
      });

      const deletedService = await db.services.findFirst({
        where: { service_name: serviceName },
      });
      expect(deletedService).toBeNull();

      // 2. Admin validates Doctor modal form, table SearchInput, and Pagination controls
      const doctorsRes = await adminPage.goto("/record/doctors", {
        waitUntil: "domcontentloaded",
      });
      expect(doctorsRes?.status()).toBeLessThan(400);
      await expect(
        adminPage.getByRole("button", { name: /Add Doctor/i })
      ).toBeVisible({ timeout: 15_000 });

      await adminPage.getByRole("button", { name: /Add Doctor/i }).click();
      const doctorSheet = adminPage.getByRole("dialog");
      await expect(doctorSheet).toBeVisible();
      await doctorSheet.getByRole("button", { name: /^Submit$/i }).click();

      await expect(
        doctorSheet.getByText(/Name must be at least 2 characters/i)
      ).toBeVisible({ timeout: 5_000 });
      await expect(
        doctorSheet.getByText(/Invalid email address/i)
      ).toBeVisible();
      await adminPage.keyboard.press("Escape");
      await expect(doctorSheet).toBeHidden({ timeout: 10_000 });

      // SearchInput + Pagination on /record/doctors
      const searchBox = adminPage.getByRole("textbox", { name: /Search records/i });
      await searchBox.fill("Cardiologist");
      await searchBox.press("Enter");
      await adminPage.waitForURL(/q=Cardiologist/, { timeout: 10_000 });
      await expect(adminPage.getByText(/Cardiologist/i).first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(adminPage.getByText(/Showing \d+–\d+ of \d+/i)).toBeVisible();
      await expect(adminPage.getByRole("button", { name: /^Previous$/i })).toBeDisabled();

      // 3. Admin validates Staff modal form
      const staffsRes = await adminPage.goto("/record/staffs", {
        waitUntil: "domcontentloaded",
      });
      expect(staffsRes?.status()).toBeLessThan(400);
      await adminPage.getByRole("button", { name: /Add New Staff/i }).click();
      const staffDialog = adminPage.getByRole("dialog");
      await expect(staffDialog).toBeVisible();
      await staffDialog.getByRole("button", { name: /Add Staff Member/i }).click();

      await expect(
        staffDialog.getByText(/Name must be at least 2 characters/i)
      ).toBeVisible({ timeout: 5_000 });
      await expect(
        staffDialog.getByText(/Invalid email address/i)
      ).toBeVisible();
      await staffDialog.getByRole("button", { name: /^Cancel$/i }).click();
      await expect(staffDialog).toBeHidden({ timeout: 10_000 });

      // 4. Verify /api/search-suggestions across all supported types (session refreshed above)
      const [docSug, patSug, typeSug, timeSug, allSug] = await Promise.all([
        adminContext.request.get("/api/search-suggestions?q=Cardiologist&type=doctor"),
        adminContext.request.get("/api/search-suggestions?q=E2E&type=from"),
        adminContext.request.get("/api/search-suggestions?q=General&type=type"),
        adminContext.request.get("/api/search-suggestions?q=10:00&type=time"),
        adminContext.request.get("/api/search-suggestions?q=E2E&type=all"),
      ]);

      expect(docSug.status()).toBe(200);
      expect(JSON.stringify(await docSug.json())).toContain("Cardiologist");

      expect(patSug.status()).toBe(200);
      expect(JSON.stringify(await patSug.json())).toContain("E2E Patient");

      expect(typeSug.status()).toBe(200);
      expect(JSON.stringify(await typeSug.json())).toContain("General Consultation");

      expect(timeSug.status()).toBe(200);
      expect(JSON.stringify(await timeSug.json())).toContain("10:00 AM");

      expect(allSug.status()).toBe(200);
      const allSugJson = (await allSug.json()) as { count: number };
      expect(allSugJson.count).toBeGreaterThan(0);

      // 5. Patient updates non-identifying profile field on /patient/registration
      const regRes = await patientPage.goto("/patient/registration", {
        waitUntil: "domcontentloaded",
      });
      expect(regRes?.status()).toBeLessThan(400);

      const firstNameInput = patientPage.locator('input[name="first_name"]');
      await expect(firstNameInput).toHaveValue("E2E", { timeout: 15_000 });

      const updatedAllergies = `${runTag} Pollen (mild)`;
      const allergiesInput = patientPage.locator('input[name="allergies"]');
      await allergiesInput.fill(updatedAllergies);

      await patientPage.getByRole("button", { name: /^Update$/i }).click();
      await expect(
        patientPage.getByText(/Patient info updated successfully|Patient profile saved/i)
      ).toBeVisible({ timeout: 15_000 });

      const updatedPatient = await db.patient.findUniqueOrThrow({
        where: { id: patientId },
        select: { allergies: true },
      });
      expect(updatedPatient.allergies).toBe(updatedAllergies);

      // 6. Patient submits a doctor review via ReviewForm on appointment detail page
      const apptRes = await patientPage.goto(
        `/record/appointments/${createdAppointmentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(apptRes?.status()).toBeLessThan(400);

      await patientPage.getByRole("button", { name: /Add New Review/i }).click();
      const reviewDialog = patientPage.getByRole("dialog");
      await expect(reviewDialog).toBeVisible();

      await reviewDialog.getByRole("button", { name: /Rate 5 out of 5/i }).click();
      await reviewDialog.locator('textarea[name="comment"]').fill(reviewComment);
      await reviewDialog.getByRole("button", { name: /^Submit$/i }).click();

      await expect(
        patientPage.getByText(/Review created successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(reviewDialog).toBeHidden({ timeout: 10_000 });

      const createdRating = await db.rating.findFirst({
        where: {
          patient_id: patientId,
          staff_id: doctorId,
          comment: reviewComment,
        },
      });
      expect(createdRating).not.toBeNull();
      expect(createdRating?.rating).toBe(5);

      // Admin verifies the new review renders on /record/doctors/[id]
      const docProfileRes = await adminPage.goto(`/record/doctors/${doctorId}`, {
        waitUntil: "domcontentloaded",
      });
      expect(docProfileRes?.status()).toBeLessThan(400);
      await expect(adminPage.getByText(reviewComment)).toBeVisible({
        timeout: 15_000,
      });

      // 7. Mobile nav drawer (bottom sheet) interaction and overflow check on 390x844
      const mobileHomeRes = await mobilePatientPage.goto("/patient", {
        waitUntil: "domcontentloaded",
      });
      expect(mobileHomeRes?.status()).toBeLessThan(400);
      await expect(
        mobilePatientPage.getByRole("navigation", { name: /Mobile navigation/i })
      ).toBeVisible({ timeout: 15_000 });
      await assertNoHorizontalOverflow(mobilePatientPage, "mobile /patient");

      await mobilePatientPage
        .getByRole("button", { name: /More navigation options/i })
        .click();
      const mobileSheet = mobilePatientPage.getByRole("dialog");
      await expect(mobileSheet).toBeVisible();
      await expect(
        mobileSheet.getByRole("heading", { name: /Navigation/i })
      ).toBeVisible();

      const firstOverflowLink = mobileSheet.locator("a[href]").first();
      await expect(firstOverflowLink).toBeVisible();
      const targetHref = await firstOverflowLink.getAttribute("href");
      await firstOverflowLink.click();
      await expect(mobileSheet).toBeHidden({ timeout: 10_000 });
      if (targetHref && targetHref !== "/patient") {
        const expectedPath = targetHref.split("?")[0];
        await mobilePatientPage.waitForURL(
          (url) =>
            `${url.pathname}${url.search}` === targetHref ||
            url.pathname === expectedPath,
          { timeout: 15_000 }
        );
      }
      await assertNoHorizontalOverflow(
        mobilePatientPage,
        `mobile drawer target ${targetHref ?? "unknown"}`
      );

      adminHealth.assertHealthy("admin CRUD & search suggestions");
      patientHealth.assertHealthy("patient profile update & doctor review");
      mobileHealth.assertHealthy("patient mobile nav drawer");
    } finally {
      await Promise.all([
        adminContext.close(),
        patientContext.close(),
        mobilePatientContext.close(),
      ]);
    }
  });
});
