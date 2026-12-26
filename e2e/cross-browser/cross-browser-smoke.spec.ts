import "../helpers/load-env";
import { clerk, setupClerkTestingToken } from "@clerk/testing/playwright";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
  type TestInfo,
} from "@playwright/test";
import db from "../../lib/db";
import { getRoleHomePath } from "../../lib/routes";
import {
  E2E_MARKER,
  E2E_PERSONAS,
  getAuthStatePath,
  type E2ERole,
} from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

function getProjectContextOptions(testInfo: TestInfo): BrowserContextOptions {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } =
    testInfo.project.use;
  return {
    ...(viewport ? { viewport } : {}),
    ...(userAgent ? { userAgent } : {}),
    ...(deviceScaleFactor ? { deviceScaleFactor } : {}),
    ...(isMobile !== undefined ? { isMobile } : {}),
    ...(hasTouch !== undefined ? { hasTouch } : {}),
  };
}

function isMobileProject(testInfo: TestInfo): boolean {
  const width = testInfo.project.use.viewport?.width ?? 1280;
  return Boolean(testInfo.project.use.isMobile) || width <= 430;
}

async function assertZeroHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function assertMobileInputsPreventZoom(
  page: Page,
  label: string,
  rootSelector = "body"
) {
  const violatingInputs = await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (!root) return [];
    const fields = Array.from(
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="file"]):not([type="range"]), textarea'
      )
    );
    const issues: string[] = [];
    for (const el of fields) {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const visible =
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0;
      if (!visible) continue;
      const fontSize = Number.parseFloat(style.fontSize);
      if (Number.isFinite(fontSize) && fontSize < 16) {
        issues.push(
          `${el.tagName.toLowerCase()}[name="${el.getAttribute("name") ?? ""}"][id="${el.id}"]=${fontSize}px`
        );
      }
    }
    return issues;
  }, rootSelector);

  expect(
    violatingInputs,
    `Sub-16px mobile inputs detected on ${label}: ${violatingInputs.join(", ")}`
  ).toEqual([]);
}

async function createRoleContext(
  browser: Browser,
  role: E2ERole,
  testInfo: TestInfo
): Promise<{ context: BrowserContext; page: Page }> {
  const baseOptions = getProjectContextOptions(testInfo);
  const homePath = getRoleHomePath(role);
  const persona = E2E_PERSONAS.find((p) => p.role === role)!;

  const context = await browser.newContext({
    ...baseOptions,
    storageState: getAuthStatePath(role),
  });
  const page = await context.newPage();

  await page.goto(homePath, { waitUntil: "domcontentloaded" });
  if (page.url().includes("/sign-in")) {
    await setupClerkTestingToken({ page });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await clerk.signIn({ page, emailAddress: persona.email });
    await page.goto(homePath, { waitUntil: "domcontentloaded" });
  }

  await expect(page).not.toHaveURL(/\/sign-in/);
  return { context, page };
}

test.describe("Cross-Browser Smoke Suite (Firefox, WebKit Desktop & Mobile)", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} XBrowser-${runId}`;

  let fixtureAppointmentId: number | null = null;

  test.beforeAll(async () => {
    const patientEmail = E2E_PERSONAS.find((p) => p.role === "patient")!.email;
    const doctorEmail = E2E_PERSONAS.find((p) => p.role === "doctor")!.email;

    const [patient, doctor] = await Promise.all([
      db.patient.findFirstOrThrow({
        where: { email: patientEmail },
        select: { id: true },
      }),
      db.doctor.findFirstOrThrow({
        where: { email: doctorEmail },
        select: { id: true },
      }),
    ]);

    const appointment = await db.appointment.create({
      data: {
        patient_id: patient.id,
        doctor_id: doctor.id,
        appointment_date: new Date(),
        time: "09:30 AM",
        type: "General Consultation",
        status: "SCHEDULED",
        note: `${runTag} Cross-browser doctor detail fixture`,
      },
    });
    fixtureAppointmentId = appointment.id;
  });

  test.afterAll(async () => {
    if (fixtureAppointmentId !== null) {
      await db.appointment.deleteMany({
        where: { id: fixtureAppointmentId },
      });
    }
  });

  test("unauthenticated /sign-in renders cleanly without overflow or sub-16px mobile inputs", async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      ...getProjectContextOptions(testInfo),
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    const health = attachRuntimeHealthMonitor(page);

    try {
      const res = await page.goto("/sign-in", {
        waitUntil: "domcontentloaded",
      });
      expect(res?.status()).toBeLessThan(400);
      await expect(
        page.getByRole("heading", { name: /Sign in to Hygieia/i })
      ).toBeVisible({ timeout: 15_000 });
      await expect(page.locator("#signin-identifier")).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^Continue$/i })
      ).toBeVisible();

      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} /sign-in`
      );
      if (isMobileProject(testInfo)) {
        await assertMobileInputsPreventZoom(
          page,
          `${testInfo.project.name} /sign-in`
        );
      }

      health.assertHealthy(`${testInfo.project.name} /sign-in`);
    } finally {
      await context.close();
    }
  });

  test("authenticated patient shell, mobile drawer, and BookAppointment Radix Select/Calendar popovers work cleanly", async ({
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const { context, page } = await createRoleContext(
      browser,
      "patient",
      testInfo
    );
    const health = attachRuntimeHealthMonitor(page);

    try {
      await expect(
        page.getByRole("heading", { name: /Welcome, E2E/i })
      ).toBeVisible({ timeout: 15_000 });
      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} /patient`
      );

      if (isMobileProject(testInfo)) {
        await expect(
          page.getByRole("navigation", { name: /Mobile navigation/i })
        ).toBeVisible({ timeout: 15_000 });

        await page
          .getByRole("button", { name: /More navigation options/i })
          .click();
        const drawer = page.getByRole("dialog");
        await expect(drawer).toBeVisible({ timeout: 10_000 });
        await expect(
          drawer.getByRole("heading", { name: /Navigation/i })
        ).toBeVisible();
        await assertZeroHorizontalOverflow(
          page,
          `${testInfo.project.name} mobile drawer open`
        );
        await page.keyboard.press("Escape");
        await expect(drawer).toBeHidden({ timeout: 10_000 });
      }

      const apptsRes = await page.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });
      expect(apptsRes?.status()).toBeLessThan(400);
      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} /record/appointments`
      );

      if (isMobileProject(testInfo)) {
        await assertMobileInputsPreventZoom(
          page,
          `${testInfo.project.name} /record/appointments`
        );
      }

      const bookBtn = page.getByRole("button", { name: /Book Appointment/i });
      await expect(bookBtn).toBeVisible({ timeout: 15_000 });
      await bookBtn.click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible({ timeout: 10_000 });

      if (isMobileProject(testInfo)) {
        await assertMobileInputsPreventZoom(
          page,
          `${testInfo.project.name} BookAppointment dialog`,
          '[role="dialog"]'
        );
      }

      await dialog.locator('button[role="combobox"]').first().click();
      const consultOption = page
        .getByRole("option", { name: /General Consultation/i })
        .first();
      await expect(consultOption).toBeVisible({ timeout: 10_000 });
      if (testInfo.project.use.hasTouch) {
        await consultOption.tap();
      } else {
        await consultOption.click();
      }
      await expect(page.getByRole("listbox")).toBeHidden({ timeout: 10_000 });

      await dialog
        .locator("textarea")
        .first()
        .fill(`${runTag} Cross-browser Radix popover verification`);

      const analyzeBtn = dialog.getByRole("button", { name: /Analyze/i });
      await analyzeBtn
        .waitFor({ state: "visible", timeout: 3_000 })
        .then(() => analyzeBtn.click())
        .catch(() => {});

      const showAllDeptsBtn = dialog.getByRole("button", {
        name: /Show all departments/i,
      });
      await showAllDeptsBtn
        .waitFor({ state: "visible", timeout: 10_000 })
        .then(() => showAllDeptsBtn.click())
        .catch(() => {});

      const physicianTrigger = dialog.locator('button[role="combobox"]').nth(1);
      await expect(physicianTrigger).toBeVisible({ timeout: 15_000 });
      await physicianTrigger.scrollIntoViewIfNeeded();
      await physicianTrigger.click();
      const doctorOption = page
        .getByRole("option", { name: /E2E Cardiologist/i })
        .first();
      await expect(doctorOption).toBeVisible({ timeout: 10_000 });
      await doctorOption.scrollIntoViewIfNeeded();
      if (testInfo.project.use.hasTouch) {
        await doctorOption.tap();
      } else {
        await doctorOption.click();
      }
      await expect(page.getByRole("listbox")).toBeHidden({ timeout: 10_000 });

      const dateTrigger = dialog.getByRole("button", {
        name: /Select appointment date/i,
      });
      await expect(dateTrigger).toBeVisible({ timeout: 15_000 });
      await expect(dateTrigger).toBeEnabled({ timeout: 15_000 });
      await dateTrigger.scrollIntoViewIfNeeded();
      await dateTrigger.click();

      const enabledDays = page.locator(
        '[role="gridcell"] button:not([disabled]), .rdp-day button:not([disabled])'
      );
      await expect(enabledDays.first()).toBeVisible({ timeout: 10_000 });
      const dayCount = await enabledDays.count();
      await enabledDays.nth(dayCount > 1 ? 1 : 0).click();

      const slotButton = dialog
        .locator("button:not([disabled])")
        .filter({ hasText: /\d{1,2}:\d{2}\s*(AM|PM)/i })
        .first();
      await expect(slotButton).toBeVisible({ timeout: 15_000 });

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden({ timeout: 10_000 });

      health.assertHealthy(
        `${testInfo.project.name} patient shell & BookAppointment`
      );
    } finally {
      await context.close();
    }
  });

  test("authenticated doctor shell and appointment detail tabs render cleanly across engines", async ({
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    expect(fixtureAppointmentId).not.toBeNull();

    const { context, page } = await createRoleContext(
      browser,
      "doctor",
      testInfo
    );
    const health = attachRuntimeHealthMonitor(page);

    try {
      await expect(page.locator("main")).toBeVisible({ timeout: 15_000 });
      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} /doctor`
      );

      const detailRes = await page.goto(
        `/record/appointments/${fixtureAppointmentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(detailRes?.status()).toBeLessThan(400);
      await expect(page.getByText(/Quick Links/i)).toBeVisible({
        timeout: 15_000,
      });
      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} /record/appointments/${fixtureAppointmentId}`
      );

      const diagnosisLink = page.getByRole("link", { name: /Diagnosis/i }).first();
      await expect(diagnosisLink).toBeVisible({ timeout: 10_000 });
      await diagnosisLink.click();
      await page.waitForURL(/category=diagnosis/, { timeout: 15_000 });
      await assertZeroHorizontalOverflow(
        page,
        `${testInfo.project.name} appointment diagnosis tab`
      );

      health.assertHealthy(
        `${testInfo.project.name} doctor shell & appointment tabs`
      );
    } finally {
      await context.close();
    }
  });
});
