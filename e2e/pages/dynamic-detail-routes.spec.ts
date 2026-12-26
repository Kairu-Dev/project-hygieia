import "../helpers/load-env";
import { expect, test } from "@playwright/test";
import { Gender } from "@prisma/client";
import db from "../../lib/db";
import {
  E2E_MARKER,
  E2E_PERSONAS,
  getAuthStatePath,
  type E2ERole,
} from "../helpers/personas";
import {
  assertNoHorizontalOverflow,
  attachRuntimeHealthMonitor,
  E2E_VIEWPORTS,
} from "../helpers/runtime-health";

test.describe.configure({ mode: "serial" });

type DynamicFixture = {
  patientId: string;
  doctorId: string;
  otherPatientId: string;
  appointmentId: number;
  otherAppointmentId: number;
  paymentId: number;
  serviceId: number;
};

let fixture: DynamicFixture;

test.beforeAll(async () => {
  const patientEmail = E2E_PERSONAS.find((p) => p.role === "patient")!.email;
  const doctorEmail = E2E_PERSONAS.find((p) => p.role === "doctor")!.email;

  const [patient, doctor] = await Promise.all([
    db.patient.findUniqueOrThrow({ where: { email: patientEmail } }),
    db.doctor.findUniqueOrThrow({ where: { email: doctorEmail } }),
  ]);

  const otherPatientId = "e2e_other_patient_fixture";
  const otherPatientEmail = "e2e.tmp.other-patient+clerk_test@example.com";

  await db.patient.upsert({
    where: { id: otherPatientId },
    update: {
      email: otherPatientEmail,
      first_name: "PrivateOther",
      last_name: "FixturePatient",
    },
    create: {
      id: otherPatientId,
      email: otherPatientEmail,
      first_name: "PrivateOther",
      last_name: "FixturePatient",
      date_of_birth: new Date("1990-02-20T00:00:00.000Z"),
      gender: Gender.MALE,
      phone: "+639171009999",
      marital_status: "Single",
      address: "999 Private Street, Makati",
      emergency_contact_name: "Private Contact",
      emergency_contact_number: "+639171009998",
      relation: "Parent",
      blood_group: "A+",
      allergies: "Penicillin",
      medical_conditions: "Hypertension",
      privacy_consent: true,
      service_consent: true,
      medical_consent: true,
      colorCode: "#0F766E",
    },
  });

  const service = await db.services.create({
    data: {
      service_name: `${E2E_MARKER} ECG Panel`,
      description: `${E2E_MARKER} Dynamic detail fixture service`,
      price: 1250,
    },
  });

  const appointment = await db.appointment.create({
    data: {
      patient_id: patient.id,
      doctor_id: doctor.id,
      appointment_date: new Date("2026-12-28T00:00:00.000Z"),
      time: "10:00 AM",
      status: "SCHEDULED",
      type: "General Consultation",
      note: `${E2E_MARKER} Dynamic detail route fixture appointment`,
      reason: `${E2E_MARKER} Routine cardiology review`,
      priority_level: "URGENT",
      priority_score: 72,
    },
  });

  const otherAppointment = await db.appointment.create({
    data: {
      patient_id: otherPatientId,
      doctor_id: doctor.id,
      appointment_date: new Date("2026-12-29T00:00:00.000Z"),
      time: "11:00 AM",
      status: "SCHEDULED",
      type: "General Consultation",
      note: `${E2E_MARKER} Private other patient appointment`,
      reason: `${E2E_MARKER} Confidential visit`,
    },
  });

  const medicalRecord = await db.medicalRecords.create({
    data: {
      patient_id: patient.id,
      doctor_id: doctor.id,
      appointment_id: appointment.id,
      treatment_plan: `${E2E_MARKER} Continue low-sodium diet`,
      notes: `${E2E_MARKER} Baseline dynamic fixture record`,
    },
  });

  await db.vitalSigns.create({
    data: {
      patient_id: patient.id,
      medical_id: medicalRecord.id,
      body_temperature: 36.7,
      systolic: 120,
      diastolic: 80,
      heartRate: "72",
      respiratory_rate: 16,
      oxygen_saturation: 99,
      weight: 62,
      height: 165,
    },
  });

  await db.diagnosis.create({
    data: {
      patient_id: patient.id,
      doctor_id: doctor.id,
      medical_id: medicalRecord.id,
      symptoms: `${E2E_MARKER} Mild intermittent palpitations`,
      diagnosis: `${E2E_MARKER} Benign sinus tachycardia`,
      notes: `${E2E_MARKER} Follow up in 2 weeks`,
      prescribed_medications: "Hydration & rest",
      follow_up_plan: "Re-evaluate in 14 days",
    },
  });

  const payment = await db.payment.create({
    data: {
      patient_id: patient.id,
      appointment_id: appointment.id,
      bill_date: new Date("2026-12-28T00:00:00.000Z"),
      payment_date: new Date("2026-12-28T00:00:00.000Z"),
      discount: 125,
      total_amount: 1250,
      amount_paid: 0,
      status: "UNPAID",
    },
  });

  await db.patientBills.create({
    data: {
      bill_id: payment.id,
      service_id: service.id,
      service_date: new Date("2026-12-28T00:00:00.000Z"),
      quantity: 1,
      unit_cost: 1250,
      total_cost: 1250,
    },
  });

  fixture = {
    patientId: patient.id,
    doctorId: doctor.id,
    otherPatientId,
    appointmentId: appointment.id,
    otherAppointmentId: otherAppointment.id,
    paymentId: payment.id,
    serviceId: service.id,
  };
});

test.afterAll(async () => {
  if (!fixture) return;
  await db.patientBills.deleteMany({
    where: {
      OR: [{ bill_id: fixture.paymentId }, { service_id: fixture.serviceId }],
    },
  });
  await db.payment.deleteMany({ where: { id: fixture.paymentId } });
  await db.appointment.deleteMany({
    where: { id: { in: [fixture.appointmentId, fixture.otherAppointmentId] } },
  });
  await db.services.deleteMany({ where: { id: fixture.serviceId } });
  await db.patient.deleteMany({ where: { id: fixture.otherPatientId } });
});

type RoleAppointmentTabSpec = {
  role: E2ERole;
  allowedTabs: string[];
  hiddenLinkLabels: string[];
  restrictedTabs: Array<{ tab: string; forbiddenHeading: RegExp }>;
};

const APPOINTMENT_TAB_SPECS: RoleAppointmentTabSpec[] = [
  {
    role: "admin",
    allowedTabs: [
      "overview",
      "charts",
      "appointments",
      "diagnosis",
      "billing",
      "medical-history",
      "payments",
    ],
    hiddenLinkLabels: [],
    restrictedTabs: [],
  },
  {
    role: "doctor",
    allowedTabs: [
      "overview",
      "charts",
      "appointments",
      "diagnosis",
      "billing",
      "medical-history",
      "payments",
    ],
    hiddenLinkLabels: [],
    restrictedTabs: [],
  },
  {
    role: "nurse",
    allowedTabs: ["overview", "charts", "appointments", "medical-history"],
    hiddenLinkLabels: ["Diagnosis", "Bills", "Payments"],
    restrictedTabs: [
      { tab: "diagnosis", forbiddenHeading: /Benign sinus tachycardia/i },
      { tab: "billing", forbiddenHeading: /Patient Bills/i },
      { tab: "payments", forbiddenHeading: /Payment History/i },
    ],
  },
  {
    role: "patient",
    allowedTabs: [
      "overview",
      "charts",
      "appointments",
      "billing",
      "medical-history",
      "payments",
    ],
    hiddenLinkLabels: ["Diagnosis"],
    restrictedTabs: [
      { tab: "diagnosis", forbiddenHeading: /Benign sinus tachycardia/i },
    ],
  },
  {
    role: "lab_technician",
    allowedTabs: ["charts", "appointments", "medical-history"],
    hiddenLinkLabels: ["Clinical Overview", "Diagnosis"],
    restrictedTabs: [
      { tab: "overview", forbiddenHeading: /Active Prescriptions|Clinical Overview/i },
      { tab: "diagnosis", forbiddenHeading: /Benign sinus tachycardia/i },
    ],
  },
  {
    role: "cashier",
    allowedTabs: [
      "charts",
      "appointments",
      "billing",
      "medical-history",
      "payments",
    ],
    hiddenLinkLabels: ["Clinical Overview", "Diagnosis"],
    restrictedTabs: [
      { tab: "overview", forbiddenHeading: /Active Prescriptions|Clinical Overview/i },
      { tab: "diagnosis", forbiddenHeading: /Benign sinus tachycardia/i },
    ],
  },
];

test.describe("Layer 2 — Dynamic Appointment Detail Tabs & Role Boundaries", () => {
  for (const spec of APPOINTMENT_TAB_SPECS) {
    test(`${spec.role} accesses permitted appointment detail tabs and enforces restricted tabs`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({
        storageState: getAuthStatePath(spec.role),
      });
      const page = await context.newPage();
      const health = attachRuntimeHealthMonitor(page);

      try {
        await page.setViewportSize({ width: 1280, height: 800 });

        for (const tab of spec.allowedTabs) {
          health.reset();
          const res = await page.goto(
            `/record/appointments/${fixture.appointmentId}?category=${tab}`,
            { waitUntil: "domcontentloaded" }
          );
          expect(
            res?.status(),
            `${spec.role} tab=${tab} should return <400`
          ).toBeLessThan(400);
          await expect(page).not.toHaveURL(/\/sign-in/);
          await expect(page.getByText(/Quick Links/i)).toBeVisible();
          await assertNoHorizontalOverflow(
            page,
            `${spec.role} appointment detail ?category=${tab} (desktop)`
          );
          health.assertHealthy(`${spec.role} appointment detail ?category=${tab}`);
        }

        for (const hiddenLabel of spec.hiddenLinkLabels) {
          await expect(
            page.getByRole("link", { name: new RegExp(`^${hiddenLabel}$`, "i") })
          ).toHaveCount(0);
        }

        for (const restricted of spec.restrictedTabs) {
          health.reset();
          await page.goto(
            `/record/appointments/${fixture.appointmentId}?category=${restricted.tab}`,
            { waitUntil: "domcontentloaded" }
          );
          await expect(page.getByText(restricted.forbiddenHeading)).toHaveCount(0);
          health.assertHealthy(
            `${spec.role} restricted appointment tab ?category=${restricted.tab}`
          );
        }

        await page.setViewportSize({ width: 390, height: 844 });
        health.reset();
        await page.goto(
          `/record/appointments/${fixture.appointmentId}?category=appointments`,
          { waitUntil: "domcontentloaded" }
        );
        await assertNoHorizontalOverflow(
          page,
          `${spec.role} appointment detail (mobile)`
        );
        health.assertHealthy(`${spec.role} appointment detail (mobile)`);
      } finally {
        await context.close();
      }
    });
  }
});

test.describe("Layer 2 — Dynamic Doctor, Patient, Payment & Checkout Detail Routes", () => {
  test("admin and doctor render /record/doctors/[id] cleanly on desktop and mobile", async ({
    browser,
  }) => {
    for (const role of ["admin", "doctor"] as const) {
      const context = await browser.newContext({
        storageState: getAuthStatePath(role),
      });
      const page = await context.newPage();
      const health = attachRuntimeHealthMonitor(page);

      try {
        for (const vp of E2E_VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          health.reset();
          const res = await page.goto(`/record/doctors/${fixture.doctorId}`, {
            waitUntil: "domcontentloaded",
          });
          expect(res?.status()).toBeLessThan(400);
          await expect(
            page.getByRole("heading", { level: 1, name: /E2E Cardiologist/i })
          ).toBeVisible();
          await assertNoHorizontalOverflow(
            page,
            `${role} /record/doctors/[id] (${vp.name})`
          );
          health.assertHealthy(`${role} /record/doctors/[id] (${vp.name})`);
        }
      } finally {
        await context.close();
      }
    }
  });

  test("patient views own profile (/patient/self & /patient/[id]) and is blocked from another patient's profile and appointment", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const page = await context.newPage();
    const health = attachRuntimeHealthMonitor(page);

    try {
      for (const vp of E2E_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const route of [
          "/patient/self",
          `/patient/${fixture.patientId}?category=medical-history`,
        ]) {
          health.reset();
          const res = await page.goto(route, { waitUntil: "domcontentloaded" });
          expect(res?.status()).toBeLessThan(400);
          await expect(page.getByText(/E2E Patient/i).first()).toBeVisible();
          await assertNoHorizontalOverflow(page, `patient ${route} (${vp.name})`);
          health.assertHealthy(`patient ${route} (${vp.name})`);
        }
      }

      health.reset();
      await page.goto(`/patient/${fixture.otherPatientId}`, {
        waitUntil: "domcontentloaded",
      });
      await expect(page).toHaveURL(/\/patient\/self(\?.*)?$/);
      await expect(page.getByText(/PrivateOther/i)).toHaveCount(0);
      health.assertHealthy("patient cross-patient profile redirect");

      health.reset();
      await page.goto(`/record/appointments/${fixture.otherAppointmentId}`, {
        waitUntil: "domcontentloaded",
      });
      await expect(page).toHaveURL(/\/patient(\?.*)?$/);
      await expect(page.getByText(/PrivateOther/i)).toHaveCount(0);
      health.assertHealthy("patient cross-patient appointment redirect");
    } finally {
      await context.close();
    }
  });

  test("clinicians (admin, doctor, nurse) view /patient/[patientId] cleanly", async ({
    browser,
  }) => {
    for (const role of ["admin", "doctor", "nurse"] as const) {
      const context = await browser.newContext({
        storageState: getAuthStatePath(role),
      });
      const page = await context.newPage();
      const health = attachRuntimeHealthMonitor(page);

      try {
        await page.setViewportSize({ width: 1280, height: 800 });
        const res = await page.goto(
          `/patient/${fixture.patientId}?category=overview`,
          { waitUntil: "domcontentloaded" }
        );
        expect(res?.status()).toBeLessThan(400);
        await expect(page.getByText(/E2E Patient/i).first()).toBeVisible();
        await assertNoHorizontalOverflow(page, `${role} /patient/[id] (desktop)`);
        health.assertHealthy(`${role} /patient/[id]`);
      } finally {
        await context.close();
      }
    }
  });

  test("admin and cashier render /record/payments/[id] cleanly on desktop and mobile", async ({
    browser,
  }) => {
    for (const role of ["admin", "cashier"] as const) {
      const context = await browser.newContext({
        storageState: getAuthStatePath(role),
      });
      const page = await context.newPage();
      const health = attachRuntimeHealthMonitor(page);

      try {
        for (const vp of E2E_VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          health.reset();
          const res = await page.goto(`/record/payments/${fixture.paymentId}`, {
            waitUntil: "domcontentloaded",
          });
          expect(res?.status()).toBeLessThan(400);
          await expect(
            page.getByRole("heading", { name: /Payment Details/i })
          ).toBeVisible();
          await expect(
            page.getByText(new RegExp(`${E2E_MARKER.replace("[", "\\[").replace("]", "\\]")} ECG Panel`))
          ).toBeVisible();
          await assertNoHorizontalOverflow(
            page,
            `${role} /record/payments/[id] (${vp.name})`
          );
          health.assertHealthy(`${role} /record/payments/[id] (${vp.name})`);
        }
      } finally {
        await context.close();
      }
    }
  });

  test("patient renders /patient/registration and /payment/failed cleanly on desktop and mobile", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: getAuthStatePath("patient"),
    });
    const page = await context.newPage();
    const health = attachRuntimeHealthMonitor(page);

    try {
      for (const vp of E2E_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        health.reset();
        const regRes = await page.goto("/patient/registration", {
          waitUntil: "domcontentloaded",
        });
        expect(regRes?.status()).toBeLessThan(400);
        await expect(
          page.getByText(/Patient Registration|Update Information|Personal Information/i).first()
        ).toBeVisible();
        await assertNoHorizontalOverflow(
          page,
          `patient /patient/registration (${vp.name})`
        );
        health.assertHealthy(`patient /patient/registration (${vp.name})`);

        health.reset();
        const failedRes = await page.goto(
          "/payment/failed?error_code=insufficient_funds",
          { waitUntil: "domcontentloaded" }
        );
        expect(failedRes?.status()).toBeLessThan(400);
        await expect(
          page.getByRole("heading", { name: /Payment Failed/i })
        ).toBeVisible();
        await expect(
          page.getByText(/Insufficient funds/i)
        ).toBeVisible();
        await assertNoHorizontalOverflow(
          page,
          `patient /payment/failed (${vp.name})`
        );
        health.assertHealthy(`patient /payment/failed (${vp.name})`);
      }
    } finally {
      await context.close();
    }
  });
});
