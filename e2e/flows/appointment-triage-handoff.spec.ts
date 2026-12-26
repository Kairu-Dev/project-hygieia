import { expect, test } from "@playwright/test";
import { E2E_MARKER, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

test.describe("Layer 3 — Cross-Role Appointment & Triage Handoff", () => {
  test("patient booking with triage symptoms propagates to doctor and nurse portals", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const patientContext = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const doctorContext = await browser.newContext({
      storageState: getAuthStatePath("doctor"),
    });
    const nurseContext = await browser.newContext({
      storageState: getAuthStatePath("nurse"),
    });

    const patientPage = await patientContext.newPage();
    const doctorPage = await doctorContext.newPage();
    const nursePage = await nurseContext.newPage();

    const patientHealth = attachRuntimeHealthMonitor(patientPage);
    const doctorHealth = attachRuntimeHealthMonitor(doctorPage);
    const nurseHealth = attachRuntimeHealthMonitor(nursePage);

    try {
      await patientPage.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });

      const bookButton = patientPage.getByRole("button", {
        name: /Book Appointment/i,
      });
      await expect(bookButton).toBeVisible();
      await bookButton.click();

      const dialog = patientPage.getByRole("dialog");
      await expect(dialog).toBeVisible();

      const typeCombobox = dialog.getByRole("combobox").first();
      await typeCombobox.click();
      await patientPage
        .getByRole("option", { name: /General Consultation/i })
        .first()
        .click();

      const symptomInput = dialog.locator("textarea").first();
      await symptomInput.fill(
        `${E2E_MARKER} Severe chest pain and shortness of breath`
      );

      const analyzeBtn = dialog.getByRole("button", { name: /Analyze/i });
      if (await analyzeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await analyzeBtn.click();
      }

      const showAllDeptsBtn = dialog.getByRole("button", {
        name: /Show all departments/i,
      });
      await showAllDeptsBtn
        .waitFor({ state: "visible", timeout: 10_000 })
        .then(() => showAllDeptsBtn.click())
        .catch(() => {});

      const physicianCombobox = dialog.getByRole("combobox").nth(1);
      await expect(physicianCombobox).toBeVisible({ timeout: 20_000 });
      await physicianCombobox.click();
      await patientPage
        .getByRole("option", { name: /E2E Cardiologist/i })
        .first()
        .click();

      const dateTrigger = dialog.getByRole("button", {
        name: /Select appointment date/i,
      });
      await expect(dateTrigger).toBeVisible({ timeout: 20_000 });
      await expect(dateTrigger).toBeEnabled({ timeout: 15_000 });
      await dateTrigger.click();

      const enabledDay = patientPage
        .locator('[role="gridcell"] button:not([disabled]), .rdp-day button:not([disabled])')
        .first();
      if (await enabledDay.isVisible({ timeout: 5000 }).catch(() => false)) {
        await enabledDay.click();
      }

      const firstSlot = dialog
        .locator("button")
        .filter({ hasText: /\d{1,2}:\d{2}\s*(AM|PM)/i })
        .first();
      await expect(firstSlot).toBeVisible({ timeout: 15_000 });
      await firstSlot.click();

      const submitBtn = dialog.getByRole("button", {
        name: /^Book Appointment$/i,
      });
      await expect(submitBtn).toBeEnabled({ timeout: 10_000 });
      await submitBtn.click();

      await expect(
        patientPage.getByText(/Appointment created successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      patientHealth.assertHealthy("patient booking flow");

      await Promise.all([
        doctorPage.goto("/record/appointments", {
          waitUntil: "domcontentloaded",
        }),
        nursePage.goto("/record/appointments?q=E2E+Patient", {
          waitUntil: "domcontentloaded",
        }),
      ]);

      await expect(doctorPage.getByText(/E2E Patient/i).first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(nursePage.getByText(/E2E Patient/i).first()).toBeVisible({
        timeout: 15_000,
      });

      await doctorPage.goto("/doctor", { waitUntil: "domcontentloaded" });
      await nursePage.goto("/nurse", { waitUntil: "domcontentloaded" });

      doctorHealth.assertHealthy("doctor appointment handoff");
      nurseHealth.assertHealthy("nurse appointment handoff");
    } finally {
      await Promise.all([
        patientContext.close(),
        doctorContext.close(),
        nurseContext.close(),
      ]);
    }
  });
});
