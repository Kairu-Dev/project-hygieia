import "../helpers/load-env";
import { expect, test } from "@playwright/test";
import db from "../../lib/db";
import { E2E_MARKER, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

test.describe("Layer 3 — Full Clinical Appointment Lifecycle", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} Lifecycle-${runId}`;
  let createdAppointmentId: number | null = null;

  test.afterAll(async () => {
    if (createdAppointmentId) {
      const medRecords = await db.medicalRecords.findMany({
        where: { appointment_id: createdAppointmentId },
        select: { id: true },
      });
      const medIds = medRecords.map((m) => m.id);
      if (medIds.length > 0) {
        await db.vitalSigns.deleteMany({ where: { medical_id: { in: medIds } } });
        await db.diagnosis.deleteMany({ where: { medical_id: { in: medIds } } });
      }
      await db.priorityAssessment.deleteMany({
        where: { appointment_id: createdAppointmentId },
      });
      await db.medicalRecords.deleteMany({
        where: { appointment_id: createdAppointmentId },
      });
      await db.appointment.deleteMany({ where: { id: createdAppointmentId } });
    }
    await db.referral.deleteMany({
      where: { reason_for_referral: { contains: runTag } },
    });
  });

  test("patient, nurse, doctor, and lab technician complete booking → triage → schedule → vitals → diagnosis → referral → completion", async ({
    browser,
  }) => {
    test.setTimeout(180_000);

    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const nurseContext = await browser.newContext({
      storageState: getAuthStatePath("nurse"),
    });
    const doctorContext = await browser.newContext({
      storageState: getAuthStatePath("doctor"),
    });
    const labContext = await browser.newContext({
      storageState: getAuthStatePath("lab_technician"),
    });

    const patientPage = await patientContext.newPage();
    const nursePage = await nurseContext.newPage();
    const doctorPage = await doctorContext.newPage();
    const labPage = await labContext.newPage();

    const patientHealth = attachRuntimeHealthMonitor(patientPage);
    const nurseHealth = attachRuntimeHealthMonitor(nursePage);
    const doctorHealth = attachRuntimeHealthMonitor(doctorPage);
    const labHealth = attachRuntimeHealthMonitor(labPage);

    try {
      // 1. Patient books appointment with symptoms
      await patientPage.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });

      await patientPage.getByRole("button", { name: /Book Appointment/i }).click();
      const bookingDialog = patientPage.getByRole("dialog");
      await expect(bookingDialog).toBeVisible();

      await bookingDialog.getByRole("combobox").first().click();
      await patientPage
        .getByRole("option", { name: /General Consultation/i })
        .first()
        .click();

      await bookingDialog
        .locator("textarea")
        .first()
        .fill(`${runTag} Chest tightness and intermittent dizziness`);

      const analyzeBtn = bookingDialog.getByRole("button", { name: /Analyze/i });
      if (await analyzeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await analyzeBtn.click();
      }

      const showAllDeptsBtn = bookingDialog.getByRole("button", {
        name: /Show all departments/i,
      });
      await showAllDeptsBtn
        .waitFor({ state: "visible", timeout: 10_000 })
        .then(() => showAllDeptsBtn.click())
        .catch(() => {});

      const physicianCombobox = bookingDialog.getByRole("combobox").nth(1);
      await expect(physicianCombobox).toBeVisible({ timeout: 20_000 });
      await physicianCombobox.click();
      await patientPage
        .getByRole("option", { name: /E2E Cardiologist/i })
        .first()
        .click();

      const dateTrigger = bookingDialog.getByRole("button", {
        name: /Select appointment date/i,
      });
      await expect(dateTrigger).toBeEnabled({ timeout: 15_000 });
      await dateTrigger.click();

      const enabledDays = patientPage.locator(
        '[role="gridcell"] button:not([disabled]), .rdp-day button:not([disabled])'
      );
      const dayCount = await enabledDays.count();
      if (dayCount > 1) {
        await enabledDays.nth(1).click();
      } else if (dayCount === 1) {
        await enabledDays.first().click();
      }

      const slotButtons = bookingDialog
        .locator("button")
        .filter({ hasText: /\d{1,2}:\d{2}\s*(AM|PM)/i });
      await expect(slotButtons.first()).toBeVisible({ timeout: 15_000 });
      const chosenSlot =
        (await slotButtons.count()) > 1 ? slotButtons.nth(1) : slotButtons.first();
      const bookedTime = (await chosenSlot.innerText()).trim();
      await chosenSlot.click();

      const submitBookingBtn = bookingDialog.getByRole("button", {
        name: /^Book Appointment$/i,
      });
      await expect(submitBookingBtn).toBeEnabled({ timeout: 10_000 });
      await submitBookingBtn.click();

      await expect(
        patientPage.getByText(/Appointment created successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const appointment = await db.appointment.findFirstOrThrow({
        where: { note: { contains: runTag } },
        orderBy: { id: "desc" },
      });
      createdAppointmentId = appointment.id;

      // 2. Nurse navigates first so Clerk refreshes short-lived session cookie, then overrides triage priority
      await nursePage.goto(
        `/record/appointments/${appointment.id}?category=appointments`,
        { waitUntil: "domcontentloaded" }
      );
      await expect(nursePage.getByText(/Vital Signs/i).first()).toBeVisible({
        timeout: 15_000,
      });

      const priorityPostRes = await nurseContext.request.post(
        "/api/appointments/priority",
        {
          data: {
            appointmentId: appointment.id,
            patientId: appointment.patient_id,
            condition: `${runTag} Acute exertional chest tightness`,
            appointmentType: "General Consultation",
            priorityScore: 94,
            priorityLevel: "EMERGENCY",
            notes: `${runTag} Escalated by triage nurse`,
            manualOverride: true,
          },
        }
      );
      expect(priorityPostRes.status()).toBe(200);
      const priorityPostJson = (await priorityPostRes.json()) as {
        success: boolean;
        data?: { priority_level: string; priority_score: number; manual_override: boolean };
      };
      expect(priorityPostJson.success).toBe(true);
      expect(priorityPostJson.data?.priority_level).toBe("EMERGENCY");
      expect(priorityPostJson.data?.priority_score).toBe(94);
      expect(priorityPostJson.data?.manual_override).toBe(true);

      const priorityGetRes = await nurseContext.request.get(
        `/api/appointments/priority?appointmentId=${appointment.id}`
      );
      expect(priorityGetRes.status()).toBe(200);
      const priorityGetJson = (await priorityGetRes.json()) as {
        success: boolean;
        data?: Array<{ priority_level: string; priority_score: number }>;
      };
      expect(priorityGetJson.success).toBe(true);
      expect(priorityGetJson.data?.[0]?.priority_level).toBe("EMERGENCY");
      expect(priorityGetJson.data?.[0]?.priority_score).toBe(94);

      // 3. Doctor transitions status to SCHEDULED via appointment management UI
      await doctorPage.goto("/record/appointments?q=E2E+Patient", {
        waitUntil: "domcontentloaded",
      });
      const targetRow = doctorPage
        .locator("tbody tr")
        .filter({ hasText: "E2E Patient" })
        .filter({ hasText: bookedTime })
        .first();
      await expect(targetRow).toBeVisible({ timeout: 15_000 });
      await targetRow.getByRole("button", { name: /^View$/i }).click();

      const viewModal = doctorPage.getByRole("dialog");
      await expect(viewModal).toBeVisible();
      await expect(viewModal.getByText(/94\/100/)).toBeVisible();
      await viewModal.getByRole("button", { name: /^Approve$/i }).click();
      await viewModal.getByRole("button", { name: /^Confirm$/i }).click();

      await expect(
        doctorPage.getByText(/Appointment scheduled successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const afterSchedule = await db.appointment.findUniqueOrThrow({
        where: { id: appointment.id },
      });
      expect(afterSchedule.status).toBe("SCHEDULED");

      // 4. Nurse records Vital Signs on /record/appointments/[id]?category=appointments
      await nursePage.goto(
        `/record/appointments/${appointment.id}?category=appointments`,
        { waitUntil: "domcontentloaded" }
      );
      await nursePage
        .getByRole("button", { name: /Add Vital Signs|Add Vitals/i })
        .click();

      const vitalsDialog = nursePage.getByRole("dialog");
      await expect(vitalsDialog).toBeVisible();
      await expect(vitalsDialog.getByText("Body Temperature (°C)")).toBeVisible();

      await vitalsDialog.getByLabel("Body Temperature (°C)").fill("37.4");
      await vitalsDialog.getByLabel("Heart Rate (BPM)").fill("88");
      await vitalsDialog.getByLabel("Systolic BP").fill("132");
      await vitalsDialog.getByLabel("Diastolic BP").fill("84");
      await vitalsDialog.getByLabel("Weight (kg)").fill("68");
      await vitalsDialog.getByLabel("Height (cm)").fill("170");
      await vitalsDialog.getByLabel("Respiratory Rate").fill("18");
      await vitalsDialog.getByLabel("Oxygen Saturation").fill("98");

      await vitalsDialog.getByRole("button", { name: /^Submit$/i }).click();
      await expect(
        nursePage.getByText(/Vital signs added successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      await nursePage.reload({ waitUntil: "domcontentloaded" });
      await expect(nursePage.getByText("37.4°C")).toBeVisible({ timeout: 15_000 });
      await expect(nursePage.getByText("132 / 84 mmHg")).toBeVisible();
      await expect(nursePage.getByText("88 bpm")).toBeVisible();

      // 5. Doctor submits Diagnosis on /record/appointments/[id]?category=diagnosis
      await doctorPage.goto(
        `/record/appointments/${appointment.id}?category=diagnosis`,
        { waitUntil: "domcontentloaded" }
      );
      await doctorPage.getByRole("button", { name: /Add Diagnosis/i }).click();

      const diagDialog = doctorPage.getByRole("dialog");
      await expect(diagDialog).toBeVisible();
      await diagDialog
        .getByLabel("Symptoms")
        .fill(`${runTag} Persistent exertional dyspnea`);
      await diagDialog
        .getByLabel("Diagnosis (Findings)")
        .fill(`${runTag} Suspected stable angina`);
      await diagDialog
        .getByLabel("Prescriptions for this patient")
        .fill("Nitroglycerin 0.4mg SL PRN");
      await diagDialog
        .getByLabel("Additional Notes")
        .fill(`${runTag} Order baseline 12-lead ECG`);
      await diagDialog
        .getByLabel("Follow Up Plan")
        .fill("Cardiology follow-up in 7 days");

      await diagDialog.getByRole("button", { name: /^Submit$/i }).click();
      await expect(
        doctorPage.getByText(/Diagnosis added successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      await doctorPage.reload({ waitUntil: "domcontentloaded" });
      await expect(
        doctorPage.getByText(`${runTag} Suspected stable angina`)
      ).toBeVisible({ timeout: 15_000 });
      await expect(
        doctorPage.getByText(`${runTag} Order baseline 12-lead ECG`)
      ).toBeVisible();

      // 6. Doctor queries /api/referrals, creates a referral, and updates its status
      const referralApiRes = await doctorContext.request.get(
        `/api/referrals?patientId=${appointment.patient_id}&doctorId=${appointment.doctor_id}`
      );
      expect(referralApiRes.status()).toBe(200);
      const referralApiJson = (await referralApiRes.json()) as {
        success: boolean;
        data?: { patient?: { id: string }; currentDoctor?: { id: string } };
      };
      expect(referralApiJson.success).toBe(true);
      expect(referralApiJson.data?.patient?.id).toBe(appointment.patient_id);
      expect(referralApiJson.data?.currentDoctor?.id).toBe(appointment.doctor_id);

      await doctorPage.setViewportSize({ width: 1280, height: 900 });
      await doctorPage.goto(
        `/record/appointments/${appointment.id}?category=appointments`,
        { waitUntil: "domcontentloaded" }
      );
      await doctorPage.getByRole("button", { name: /Create Referral/i }).click();

      const refDialog = doctorPage.getByRole("dialog");
      await expect(refDialog).toBeVisible();
      await expect(
        refDialog.getByRole("heading", { name: /Create Patient Referral/i })
      ).toBeVisible({ timeout: 15_000 });

      const refSelects = refDialog.getByRole("combobox");
      await refSelects.nth(0).scrollIntoViewIfNeeded();
      await refSelects.nth(0).click();
      await doctorPage.getByRole("option", { name: /^Consultation$/i }).click();

      await refSelects.nth(1).scrollIntoViewIfNeeded();
      await refSelects.nth(1).click();
      await doctorPage.getByRole("option", { name: /^Urgent$/i }).click();

      await refSelects.nth(2).scrollIntoViewIfNeeded();
      await refSelects.nth(2).click();
      const deptOption = doctorPage
        .getByRole("option", { name: /Cardiovascular|Cardiology/i })
        .first();
      await expect(deptOption).toBeVisible();
      await deptOption.scrollIntoViewIfNeeded();
      await deptOption.click();

      await refDialog.getByRole("button", { name: /External Referral/i }).click();
      await refDialog
        .getByLabel("External Doctor Name")
        .fill("Dr. E2E External Cardiologist");
      await refDialog
        .getByLabel("External Facility/Hospital")
        .fill("Hygieia Heart Institute");
      await refDialog.getByLabel("Contact Information").fill("+639170001122");

      await refDialog
        .getByLabel("Reason for Referral")
        .fill(`${runTag} Stress echocardiography evaluation`);
      await refDialog
        .getByLabel("Diagnosis (if known)")
        .fill(`${runTag} Suspected stable angina`);
      await refDialog
        .getByLabel("Clinical Notes")
        .fill(`${runTag} Urgent specialist clearance requested`);

      const submitRefBtn = refDialog.getByRole("button", {
        name: /Submit Referral/i,
      });
      await expect(submitRefBtn).toBeEnabled({ timeout: 10_000 });
      await submitRefBtn.click();
      await expect(
        doctorPage.getByText(/Referral created/i)
      ).toBeVisible({ timeout: 20_000 });

      await doctorPage.goto("/doctor/referral-management", {
        waitUntil: "domcontentloaded",
      });
      await doctorPage.getByRole("tab", { name: /Outbox/i }).click();
      const referralArticle = doctorPage
        .locator("article")
        .filter({ hasText: `${runTag} Stress echocardiography evaluation` })
        .first();
      await expect(referralArticle).toBeVisible({ timeout: 15_000 });
      await referralArticle
        .getByRole("button", { name: /Review Referral/i })
        .click();

      const refDetailDialog = doctorPage.getByRole("dialog");
      await expect(refDetailDialog).toBeVisible();
      await refDetailDialog
        .getByRole("button", { name: /Cancel Referral/i })
        .click();
      await expect(
        doctorPage.getByText(/Referral marked as cancelled/i)
      ).toBeVisible({ timeout: 15_000 });

      // 7. Lab Technician inspects /record/medical-records and appointment medical history
      const labRes = await labPage.goto("/record/medical-records?q=E2E+Patient", {
        waitUntil: "domcontentloaded",
      });
      expect(labRes?.status()).toBeLessThan(400);
      await expect(labPage.getByText(/E2E Patient/i).first()).toBeVisible({
        timeout: 15_000,
      });

      const labHistoryRes = await labPage.goto(
        `/record/appointments/${appointment.id}?category=medical-history`,
        { waitUntil: "domcontentloaded" }
      );
      expect(labHistoryRes?.status()).toBeLessThan(400);
      await expect(
        labPage.getByRole("heading", { name: /Medical History/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(labPage.getByText(/1 found/i).first()).toBeVisible({
        timeout: 15_000,
      });
      await labPage.getByText(/1 found/i).first().click();
      await expect(
        labPage.getByText(`${runTag} Suspected stable angina`)
      ).toBeVisible({ timeout: 15_000 });

      // 8. Doctor marks appointment COMPLETED
      await doctorPage.goto("/record/appointments?q=E2E+Patient", {
        waitUntil: "domcontentloaded",
      });
      const rowToComplete = doctorPage
        .locator("tbody tr")
        .filter({ hasText: "E2E Patient" })
        .filter({ hasText: bookedTime })
        .first();
      await expect(rowToComplete).toBeVisible({ timeout: 15_000 });
      await rowToComplete.getByRole("button", { name: /^View$/i }).click();

      const completeModal = doctorPage.getByRole("dialog");
      await expect(completeModal).toBeVisible();
      await completeModal.getByRole("button", { name: /^Completed$/i }).click();
      await completeModal.getByRole("button", { name: /^Confirm$/i }).click();

      await expect(
        doctorPage.getByText(/Appointment completed successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      const afterComplete = await db.appointment.findUniqueOrThrow({
        where: { id: appointment.id },
      });
      expect(afterComplete.status).toBe("COMPLETED");

      patientHealth.assertHealthy("patient full clinical lifecycle");
      nurseHealth.assertHealthy("nurse full clinical lifecycle");
      doctorHealth.assertHealthy("doctor full clinical lifecycle");
      labHealth.assertHealthy("lab technician full clinical lifecycle");
    } finally {
      await Promise.all([
        patientContext.close(),
        nurseContext.close(),
        doctorContext.close(),
        labContext.close(),
      ]);
    }
  });
});
