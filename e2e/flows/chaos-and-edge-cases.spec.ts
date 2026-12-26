import "../helpers/load-env";
import { expect, test, type Page } from "@playwright/test";
import { Gender } from "@prisma/client";
import db from "../../lib/db";
import { E2E_MARKER, E2E_PERSONAS, getAuthStatePath } from "../helpers/personas";
import { attachRuntimeHealthMonitor } from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

const STACK_TRACE_PATTERNS = [
  /PrismaClient[A-Za-z]*Error/i,
  /node_modules[\\/]/i,
  /\bat\s+[A-Za-z0-9_$.]+\s+\([^)]+:\d+:\d+\)/,
];

function assertNoStackOrPhiLeak(bodyText: string, label: string) {
  for (const pattern of STACK_TRACE_PATTERNS) {
    expect(
      bodyText,
      `Potential stack trace leaked on ${label}`
    ).not.toMatch(pattern);
  }
  expect(
    bodyText,
    `Other patient PHI leaked on ${label}`
  ).not.toContain("PrivateChaosOther");
}

async function prepareBookingDialog(
  page: Page,
  noteText: string
): Promise<{ chosenSlotText: string }> {
  await page.goto("/record/appointments", { waitUntil: "domcontentloaded" });

  const bookButton = page.getByRole("button", { name: /Book Appointment/i });
  await expect(bookButton).toBeVisible({ timeout: 15_000 });
  await bookButton.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByRole("combobox").first().click();
  await page
    .getByRole("option", { name: /General Consultation/i })
    .first()
    .click();

  await dialog.locator("textarea").first().fill(noteText);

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
  await page
    .getByRole("option", { name: /E2E Cardiologist/i })
    .first()
    .click();

  const dateTrigger = dialog.getByRole("button", {
    name: /Select appointment date/i,
  });
  await expect(dateTrigger).toBeVisible({ timeout: 20_000 });
  await expect(dateTrigger).toBeEnabled({ timeout: 15_000 });
  await dateTrigger.click();

  // Pick the 2nd enabled day so slots are never filtered by current time of day
  const enabledDays = page.locator(
    '[role="gridcell"] button:not([disabled]), .rdp-day button:not([disabled])'
  );
  await expect(enabledDays.first()).toBeVisible({ timeout: 10_000 });
  const dayCount = await enabledDays.count();
  await enabledDays.nth(dayCount > 1 ? 1 : 0).click();

  const firstAvailableSlot = dialog
    .locator("button:not([disabled])")
    .filter({ hasText: /\d{1,2}:\d{2}\s*(AM|PM)/i })
    .first();
  await expect(firstAvailableSlot).toBeVisible({ timeout: 15_000 });
  const chosenSlotText = (await firstAvailableSlot.innerText()).trim();
  await firstAvailableSlot.click();

  return { chosenSlotText };
}

test.describe("Layer 3 — Chaos, Adversarial Edge Cases & Error Recovery", () => {
  const runId = Date.now().toString().slice(-6);
  const runTag = `${E2E_MARKER} Chaos-${runId}`;
  const xssServiceName = `${E2E_MARKER} <img src=x onerror="window.__xssFired=true"> ${runId}`;
  const otherPatientId = `e2e_chaos_other_${runId}`;
  const otherPatientEmail = `e2e.tmp.chaos-${runId}+clerk_test@example.com`;

  let patientId = "";
  let doctorId = "";
  let fixtureAppointmentId = 0;
  let fixturePaymentId = 0;
  let fixtureServiceId = 0;

  test.beforeAll(async () => {
    const patientEmail = E2E_PERSONAS.find((p) => p.role === "patient")!.email;
    const doctorEmail = E2E_PERSONAS.find((p) => p.role === "doctor")!.email;

    const [patient, doctor] = await Promise.all([
      db.patient.findUniqueOrThrow({ where: { email: patientEmail } }),
      db.doctor.findUniqueOrThrow({ where: { email: doctorEmail } }),
    ]);

    patientId = patient.id;
    doctorId = doctor.id;

    await db.patient.upsert({
      where: { id: otherPatientId },
      update: {
        email: otherPatientEmail,
        first_name: "PrivateChaosOther",
        last_name: "IsolatedPatient",
      },
      create: {
        id: otherPatientId,
        email: otherPatientEmail,
        first_name: "PrivateChaosOther",
        last_name: "IsolatedPatient",
        date_of_birth: new Date("1991-04-12T00:00:00.000Z"),
        gender: Gender.MALE,
        phone: "+639171008888",
        marital_status: "single",
        address: "888 Isolated Ave, Taguig",
        emergency_contact_name: "Isolated Contact",
        emergency_contact_number: "+639171008887",
        relation: "other",
        blood_group: "B+",
        allergies: "None",
        medical_conditions: "None",
        privacy_consent: true,
        service_consent: true,
        medical_consent: true,
        colorCode: "#0F766E",
      },
    });

    const service = await db.services.create({
      data: {
        service_name: `${runTag} Billing Fixture Service`,
        description: `${runTag} Service for chaos billing checks`,
        price: 800,
      },
    });
    fixtureServiceId = service.id;

    const appointment = await db.appointment.create({
      data: {
        patient_id: patient.id,
        doctor_id: doctor.id,
        appointment_date: new Date("2027-01-15T00:00:00.000Z"),
        time: "03:00 PM",
        status: "SCHEDULED",
        type: "General Consultation",
        note: `${runTag} Chaos fixture appointment`,
        reason: `${runTag} Edge-case verification`,
      },
    });
    fixtureAppointmentId = appointment.id;

    const payment = await db.payment.create({
      data: {
        patient_id: patient.id,
        appointment_id: appointment.id,
        bill_date: new Date("2027-01-15T00:00:00.000Z"),
        payment_date: new Date("2027-01-15T00:00:00.000Z"),
        discount: 0,
        total_amount: 800,
        amount_paid: 0,
        status: "UNPAID",
      },
    });
    fixturePaymentId = payment.id;

    await db.patientBills.create({
      data: {
        bill_id: payment.id,
        service_id: service.id,
        service_date: new Date("2027-01-15T00:00:00.000Z"),
        quantity: 1,
        unit_cost: 800,
        total_cost: 800,
      },
    });
  });

  test.afterAll(async () => {
    await db.patientBills.deleteMany({
      where: {
        OR: [
          { bill_id: fixturePaymentId },
          { service_id: fixtureServiceId },
          { service: { service_name: xssServiceName } },
        ],
      },
    });
    await db.payment.deleteMany({ where: { id: fixturePaymentId } });
    await db.priorityAssessment.deleteMany({
      where: {
        appointment: { note: { contains: runTag } },
      },
    });
    await db.appointment.deleteMany({
      where: {
        OR: [
          { id: fixtureAppointmentId },
          { note: { contains: runTag } },
        ],
      },
    });
    await db.services.deleteMany({
      where: {
        OR: [{ id: fixtureServiceId }, { service_name: xssServiceName }],
      },
    });
    await db.patient.deleteMany({ where: { id: otherPatientId } });
  });

  test("malformed and non-existent dynamic URLs fail gracefully with zero 5xx or client crashes", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const page = await context.newPage();
    const health = attachRuntimeHealthMonitor(page);

    try {
      const notFoundRoutes = [
        "/record/appointments/abc",
        "/record/appointments/99999999",
        "/record/doctors/nonexistent-e2e-doctor-id",
        "/record/payments/abc",
        "/record/payments/12abc",
        "/record/payments/99999999",
        "/patient/nonexistent-e2e-patient-id",
      ];

      for (const route of notFoundRoutes) {
        health.reset();
        const response = await page.goto(route, {
          waitUntil: "domcontentloaded",
        });
        expect(
          [200, 404],
          `${route} should return 404 or streamed 200 not-found boundary`
        ).toContain(response?.status());
        await expect(page).not.toHaveURL(/\/sign-in/);
        await expect(
          page.getByText(/404|could not be found|not found/i).first()
        ).toBeVisible({ timeout: 10_000 });

        const bodyText = await page.locator("body").innerText();
        assertNoStackOrPhiLeak(bodyText, route);

        const issues = health.getIssues();
        expect(issues.pageErrors, `pageErrors on ${route}`).toEqual([]);
        expect(issues.hydrationWarnings, `hydrationWarnings on ${route}`).toEqual([]);
        expect(issues.serverErrors, `serverErrors on ${route}`).toEqual([]);
      }

      // Invalid ?category= falls back cleanly to default charts tab with HTTP 200
      health.reset();
      const bogusCategoryRes = await page.goto(
        `/record/appointments/${fixtureAppointmentId}?category=bogus-invalid-tab`,
        { waitUntil: "domcontentloaded" }
      );
      expect(bogusCategoryRes?.status()).toBe(200);
      await expect(page.getByText(/Quick Links/i)).toBeVisible({
        timeout: 15_000,
      });
      health.assertHealthy("appointment detail invalid ?category= fallback");
    } finally {
      await context.close();
    }
  });

  test("direct API IDOR and RBAC tampering is rejected across roles without PHI or stack leaks", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const patientCtx = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const labCtx = await browser.newContext({
      storageState: getAuthStatePath("lab_technician"),
    });
    const cashierCtx = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });
    const unauthCtx = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });

    try {
      // Refresh Clerk __session cookie via browser navigation before context.request.* calls
      const [patientPage, labPage, cashierPage] = await Promise.all([
        patientCtx.newPage(),
        labCtx.newPage(),
        cashierCtx.newPage(),
      ]);

      await Promise.all([
        patientPage.goto("/patient", { waitUntil: "domcontentloaded" }),
        labPage.goto("/record/medical-records", { waitUntil: "domcontentloaded" }),
        cashierPage.goto("/record/billing", { waitUntil: "domcontentloaded" }),
      ]);

      // Patient tampering & IDOR probes
      const patientProbes = [
        {
          label: "patient POST /api/appointments/create",
          expectedStatus: 403,
          res: await patientCtx.request.post("/api/appointments/create", {
            data: { patientId, targetDoctorId: doctorId, condition: "Tamper" },
          }),
        },
        {
          label: "patient POST /api/appointments/priority",
          expectedStatus: 403,
          res: await patientCtx.request.post("/api/appointments/priority", {
            data: {
              patientId,
              appointmentId: fixtureAppointmentId,
              priorityScore: 99,
              priorityLevel: "EMERGENCY",
              manualOverride: true,
            },
          }),
        },
        {
          label: "patient IDOR GET /api/appointments/priority?patientId=other",
          expectedStatus: 403,
          res: await patientCtx.request.get(
            `/api/appointments/priority?patientId=${encodeURIComponent(otherPatientId)}`
          ),
        },
        {
          label: "patient GET /api/appointments/stats",
          expectedStatus: 403,
          res: await patientCtx.request.get("/api/appointments/stats"),
        },
        {
          label: "patient GET /api/referrals",
          expectedStatus: 403,
          res: await patientCtx.request.get(
            `/api/referrals?patientId=${encodeURIComponent(patientId)}&doctorId=${encodeURIComponent(doctorId)}`
          ),
        },
        {
          label: "patient GET /api/search-suggestions",
          expectedStatus: 403,
          res: await patientCtx.request.get("/api/search-suggestions?q=E2E&type=from"),
        },
        {
          label: "patient POST /api/payments/updateStatus",
          expectedStatus: 403,
          res: await patientCtx.request.post("/api/payments/updateStatus", {
            data: { paymentId: fixturePaymentId, method: "CASH", amount: 800 },
          }),
        },
        {
          label: "patient POST /api/payments/createCheckoutSession invalid payload",
          expectedStatus: 400,
          res: await patientCtx.request.post("/api/payments/createCheckoutSession", {
            data: {
              amount: -500,
              paymentMethod: "crypto",
              successUrl: "http://localhost:3005/payment/success",
              cancelUrl: "http://localhost:3005/payment/failed",
            },
          }),
        },
        {
          label: "patient POST /api/payment/createpaymentmethod disabled relay",
          expectedStatus: 410,
          res: await patientCtx.request.post("/api/payment/createpaymentmethod", {
            data: {},
          }),
        },
      ];

      for (const probe of patientProbes) {
        expect(probe.res.status(), probe.label).toBe(probe.expectedStatus);
        assertNoStackOrPhiLeak(await probe.res.text(), probe.label);
      }

      const checkAdminRes = await patientCtx.request.get("/api/check-admin");
      expect(checkAdminRes.status()).toBe(200);
      expect(await checkAdminRes.json()).toEqual({ isAdmin: false });

      // Lab technician restricted endpoint probes
      const labProbes = [
        {
          label: "lab POST /api/appointments/priority",
          res: await labCtx.request.post("/api/appointments/priority", {
            data: { patientId, priorityScore: 80, priorityLevel: "URGENT" },
          }),
        },
        {
          label: "lab POST /api/appointments/create",
          res: await labCtx.request.post("/api/appointments/create", {
            data: { patientId, targetDoctorId: doctorId },
          }),
        },
        {
          label: "lab POST /api/payments/updateStatus",
          res: await labCtx.request.post("/api/payments/updateStatus", {
            data: { paymentId: fixturePaymentId, method: "CASH", amount: 100 },
          }),
        },
        {
          label: "lab GET /api/referrals",
          res: await labCtx.request.get(
            `/api/referrals?patientId=${encodeURIComponent(patientId)}&doctorId=${encodeURIComponent(doctorId)}`
          ),
        },
        {
          label: "lab GET /api/appointments/stats",
          res: await labCtx.request.get("/api/appointments/stats"),
        },
      ];

      for (const probe of labProbes) {
        expect(probe.res.status(), probe.label).toBe(403);
        assertNoStackOrPhiLeak(await probe.res.text(), probe.label);
      }

      // Cashier restricted clinical endpoint probes
      const cashierProbes = [
        {
          label: "cashier POST /api/appointments/priority",
          res: await cashierCtx.request.post("/api/appointments/priority", {
            data: { patientId, priorityScore: 70, priorityLevel: "URGENT" },
          }),
        },
        {
          label: "cashier POST /api/appointments/create",
          res: await cashierCtx.request.post("/api/appointments/create", {
            data: { patientId, targetDoctorId: doctorId },
          }),
        },
        {
          label: "cashier GET /api/referrals",
          res: await cashierCtx.request.get(
            `/api/referrals?patientId=${encodeURIComponent(patientId)}&doctorId=${encodeURIComponent(doctorId)}`
          ),
        },
      ];

      for (const probe of cashierProbes) {
        expect(probe.res.status(), probe.label).toBe(403);
        assertNoStackOrPhiLeak(await probe.res.text(), probe.label);
      }

      // Unauthenticated API & forged PayMongo webhook probes
      const unauthWebhookRes = await unauthCtx.request.post(
        "/api/payments/webhooks/paymongo",
        {
          headers: { "paymongo-signature": "t=1700000000,te=deadbeef,li=" },
          data: { data: { attributes: { type: "payment.paid" } } },
        }
      );
      expect(unauthWebhookRes.status()).toBe(401);

      const unauthDoctorsRes = await unauthCtx.request.get("/api/doctors");
      expect(unauthDoctorsRes.status()).toBe(401);

      const unauthUpdateRes = await unauthCtx.request.post(
        "/api/payments/updateStatus",
        {
          data: { paymentId: fixturePaymentId, method: "CASH", amount: 100 },
        }
      );
      expect(unauthUpdateRes.status()).toBe(401);
    } finally {
      await Promise.all([
        patientCtx.close(),
        labCtx.close(),
        cashierCtx.close(),
        unauthCtx.close(),
      ]);
    }
  });

  test("worst-case, negative-value, empty, and XSS-like form inputs are rejected or safely escaped", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const adminCtx = await browser.newContext({
      storageState: getAuthStatePath("admin"),
    });
    const cashierCtx = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });

    const adminPage = await adminCtx.newPage();
    const cashierPage = await cashierCtx.newPage();
    const adminHealth = attachRuntimeHealthMonitor(adminPage);
    const cashierHealth = attachRuntimeHealthMonitor(cashierPage);

    try {
      // 1. Admin /system-settings: empty, negative price, and XSS-like service name
      const settingsRes = await adminPage.goto("/system-settings", {
        waitUntil: "domcontentloaded",
      });
      expect(settingsRes?.status()).toBeLessThan(400);

      await adminPage.getByRole("button", { name: /Add New Service/i }).click();
      const serviceDialog = adminPage.getByRole("dialog");
      await expect(serviceDialog).toBeVisible();

      // Empty submission blocked
      await serviceDialog.getByRole("button", { name: /^Submit$/i }).click();
      await expect(
        serviceDialog.getByText(/Service name must be at least 2 characters/i)
      ).toBeVisible({ timeout: 5_000 });
      await expect(
        serviceDialog.getByText(/Service price must be a positive number/i)
      ).toBeVisible();

      // Negative price blocked
      await serviceDialog
        .locator('input[name="service_name"]')
        .fill(`${runTag} Negative Price`);
      await serviceDialog.locator('input[name="price"]').fill("-250");
      await serviceDialog
        .locator('textarea[name="description"]')
        .fill("Should be rejected for negative price");
      await serviceDialog.getByRole("button", { name: /^Submit$/i }).click();
      await expect(
        serviceDialog.getByText(/Service price must be a positive number/i)
      ).toBeVisible({ timeout: 5_000 });

      // XSS-like payload safely accepted as text and rendered escaped without execution
      await serviceDialog
        .locator('input[name="service_name"]')
        .fill(xssServiceName);
      await serviceDialog.locator('input[name="price"]').fill("150");
      await serviceDialog
        .locator('textarea[name="description"]')
        .fill(`<script>window.__xssFired=true</script> ${runTag}`);
      await serviceDialog.getByRole("button", { name: /^Submit$/i }).click();

      await expect(
        adminPage.getByText(/Service added successfully/i)
      ).toBeVisible({ timeout: 15_000 });
      await expect(serviceDialog).toBeHidden({ timeout: 10_000 });

      const xssRow = adminPage.locator("tr", { hasText: xssServiceName }).first();
      await expect(xssRow).toBeVisible({ timeout: 15_000 });
      const xssFired = await adminPage.evaluate(() =>
        Reflect.get(window, "__xssFired")
      );
      expect(xssFired).toBeUndefined();

      // 2. Cashier billing tab: negative quantity on Add Bill & negative/>100% discount on Generate Final Bill
      const billingRes = await cashierPage.goto(
        `/record/appointments/${fixtureAppointmentId}?category=billing`,
        { waitUntil: "domcontentloaded" }
      );
      expect(billingRes?.status()).toBeLessThan(400);

      await cashierPage.getByRole("button", { name: /Add Bill/i }).click();
      const addBillDialog = cashierPage.getByRole("dialog");
      await expect(addBillDialog).toBeVisible();

      await addBillDialog.getByRole("combobox").first().click();
      await cashierPage
        .getByRole("option", { name: new RegExp(`${runId}.*Billing Fixture Service`, "i") })
        .first()
        .click();
      await addBillDialog.locator('input[name="quantity"]').fill("-3");
      await addBillDialog.getByRole("button", { name: /Submit Bill/i }).click();

      await expect(
        addBillDialog.getByText(/Quantity must be a positive whole number/i)
      ).toBeVisible({ timeout: 5_000 });
      await cashierPage.keyboard.press("Escape");
      await expect(addBillDialog).toBeHidden({ timeout: 10_000 });

      await cashierPage
        .getByRole("button", { name: /Generate Final Bill/i })
        .click();
      const genBillDialog = cashierPage.getByRole("dialog");
      await expect(genBillDialog).toBeVisible();

      await genBillDialog.locator('input[name="discount"]').fill("-10");
      await genBillDialog.getByRole("button", { name: /^Generate Bill$/i }).click();
      await expect(
        genBillDialog.getByText(/Discount must be a number between 0 and 100/i)
      ).toBeVisible({ timeout: 5_000 });

      await genBillDialog.locator('input[name="discount"]').fill("150");
      await genBillDialog.getByRole("button", { name: /^Generate Bill$/i }).click();
      await expect(
        genBillDialog.getByText(/Discount must be a number between 0 and 100/i)
      ).toBeVisible({ timeout: 5_000 });

      await cashierPage.keyboard.press("Escape");
      await expect(genBillDialog).toBeHidden({ timeout: 10_000 });

      adminHealth.assertHealthy("admin worst-case & XSS service inputs");
      cashierHealth.assertHealthy("cashier negative billing & discount inputs");
    } finally {
      await Promise.all([adminCtx.close(), cashierCtx.close()]);
    }
  });

  test("rapid double-submit and concurrent duplicate-timeslot booking prevent duplicate records", async ({
    browser,
  }) => {
    test.setTimeout(150_000);

    const ctx1 = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const ctx2 = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });

    const page1 = await ctx1.newPage();
    const page2 = await ctx2.newPage();
    const health1 = attachRuntimeHealthMonitor(page1);
    const health2 = attachRuntimeHealthMonitor(page2);

    const doubleSubmitNote = `${runTag} Double-submit resilience check`;
    const duplicateSlotNote = `${runTag} Concurrent duplicate-slot check`;

    try {
      // Open both booking dialogs on the same doctor, date, and slot before submitting
      const { chosenSlotText: slot1 } = await prepareBookingDialog(
        page1,
        doubleSubmitNote
      );
      const { chosenSlotText: slot2 } = await prepareBookingDialog(
        page2,
        duplicateSlotNote
      );
      expect(slot2).toBe(slot1);

      // Rapid same-tick double-click on page1 submit button
      const dialog1 = page1.getByRole("dialog");
      const submit1 = dialog1.getByRole("button", { name: /^Book Appointment$/i });
      await expect(submit1).toBeEnabled({ timeout: 10_000 });

      await submit1.evaluate((btn: HTMLButtonElement) => {
        btn.click();
        btn.click();
      });

      await expect(
        page1.getByText(/Appointment created successfully/i)
      ).toBeVisible({ timeout: 15_000 });

      // Confirm only 1 record was persisted despite rapid double-click
      const firstBatch = await db.appointment.findMany({
        where: { note: doubleSubmitNote },
      });
      expect(firstBatch).toHaveLength(1);

      // Page2 submits the exact same already-booked timeslot -> rejected by server guard
      const dialog2 = page2.getByRole("dialog");
      const submit2 = dialog2.getByRole("button", { name: /^Book Appointment$/i });
      await expect(submit2).toBeEnabled({ timeout: 10_000 });
      await submit2.click();

      await expect(
        page2.getByText(/This time slot is already booked/i)
      ).toBeVisible({ timeout: 15_000 });

      const duplicateBatch = await db.appointment.findMany({
        where: { note: duplicateSlotNote },
      });
      expect(duplicateBatch).toHaveLength(0);

      health1.assertHealthy("patient rapid double-submit booking");
      health2.assertHealthy("patient duplicate-timeslot rejection");
    } finally {
      await Promise.all([ctx1.close(), ctx2.close()]);
    }
  });

  test("forced API 500 and network abort recover cleanly in PayButton and TimeSlotSelector", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    const cashierCtx = await browser.newContext({
      storageState: getAuthStatePath("cashier"),
    });
    const patientCtx = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });

    const cashierPage = await cashierCtx.newPage();
    const patientPage = await patientCtx.newPage();
    const cashierHealth = attachRuntimeHealthMonitor(cashierPage);
    const patientHealth = attachRuntimeHealthMonitor(patientPage);

    try {
      // 1. PayButton recovery on forced HTTP 500 and network abort
      const paymentRes = await cashierPage.goto(
        `/record/payments/${fixturePaymentId}`,
        { waitUntil: "domcontentloaded" }
      );
      expect(paymentRes?.status()).toBeLessThan(400);

      await cashierPage.getByRole("button", { name: /Pay Now/i }).click();
      await cashierPage.getByRole("button", { name: /^GCash$/i }).click();
      const continueBtn = cashierPage.getByRole("button", {
        name: /Continue to Secure Checkout/i,
      });
      await expect(continueBtn).toBeVisible();

      // Forced 500 JSON error
      await cashierPage.route("**/api/payments/createCheckoutSession", (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Simulated gateway outage" }),
        })
      );

      await continueBtn.click();
      const alertBox = cashierPage.locator(
        '[role="alert"]:not(#__next-route-announcer__)'
      );
      await expect(alertBox).toContainText(/Simulated gateway outage/i, {
        timeout: 10_000,
      });
      await expect(continueBtn).toBeEnabled();

      // Forced network abort
      await cashierPage.unroute("**/api/payments/createCheckoutSession");
      await cashierPage.route("**/api/payments/createCheckoutSession", (route) =>
        route.abort("failed")
      );

      await continueBtn.click();
      await expect(alertBox).toContainText(
        /Network error while starting payment checkout/i,
        { timeout: 10_000 }
      );
      await expect(continueBtn).toBeEnabled();

      const cashierIssues = cashierHealth.getIssues();
      expect(cashierIssues.pageErrors).toEqual([]);
      expect(cashierIssues.hydrationWarnings).toEqual([]);

      // 2. TimeSlotSelector recovery when /api/appointments/booked fails with 500
      await patientPage.route("**/api/appointments/booked", (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Simulated booked-slots failure" }),
        })
      );

      await patientPage.goto("/record/appointments", {
        waitUntil: "domcontentloaded",
      });
      await patientPage.getByRole("button", { name: /Book Appointment/i }).click();
      const dialog = patientPage.getByRole("dialog");
      await expect(dialog).toBeVisible();

      await dialog.getByRole("combobox").first().click();
      await patientPage
        .getByRole("option", { name: /General Consultation/i })
        .first()
        .click();
      await dialog
        .locator("textarea")
        .first()
        .fill(`${runTag} Forced 500 slot lookup recovery`);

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
      await expect(dateTrigger).toBeEnabled({ timeout: 15_000 });
      await dateTrigger.click();
      const enabledDays = patientPage.locator(
        '[role="gridcell"] button:not([disabled]), .rdp-day button:not([disabled])'
      );
      await enabledDays.nth((await enabledDays.count()) > 1 ? 1 : 0).click();

      await expect(
        dialog.getByText(/Could not verify booked slots right now/i)
      ).toBeVisible({ timeout: 15_000 });

      const patientIssues = patientHealth.getIssues();
      expect(patientIssues.pageErrors).toEqual([]);
      expect(patientIssues.hydrationWarnings).toEqual([]);
    } finally {
      await Promise.all([cashierCtx.close(), patientCtx.close()]);
    }
  });
});
