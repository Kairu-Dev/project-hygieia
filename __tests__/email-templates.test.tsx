import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CancelledAppointmentEmail,
  CompletedAppointmentEmail,
  DoctorWelcomeEmail,
  HygieiaEmailShell,
  PaymentReceiptEmail,
  ReferralEmail,
  ScheduledAppointmentEmail,
  StaffWelcomeEmail,
} from "@/components/email-template";
import { getAppBaseUrl } from "@/lib/app-url";

const { mockSendMail, mockLogServerError, mockIsE2ETestMode } = vi.hoisted(() => ({
  mockSendMail: vi.fn(),
  mockLogServerError: vi.fn(),
  mockIsE2ETestMode: vi.fn(() => false),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: mockSendMail,
    })),
  },
}));

vi.mock("@/lib/logger", () => ({
  logServerError: mockLogServerError,
}));

vi.mock("@/lib/e2e-mode", () => ({
  isE2ETestMode: mockIsE2ETestMode,
}));

import {
  sendAppointmentEmail,
  sendDoctorWelcomeEmail,
  sendReferralEmail,
  sendStaffWelcomeEmail,
} from "@/lib/email-service";

describe("getAppBaseUrl", () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl;
    }
  });

  it("falls back to http://localhost:3000 when unset or invalid", () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;
    expect(getAppBaseUrl()).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_BASE_URL = "not-a-url";
    expect(getAppBaseUrl()).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_BASE_URL = "javascript:alert(1)";
    expect(getAppBaseUrl()).toBe("http://localhost:3000");
  });

  it("normalizes valid http/https URLs to origin", () => {
    process.env.NEXT_PUBLIC_BASE_URL = "https://hygieia.example.com/some/path/";
    expect(getAppBaseUrl()).toBe("https://hygieia.example.com");
  });
});

describe("transactional email templates", () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_BASE_URL = "https://hygieia.example.com";
  });

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl;
    }
  });

  it("deduplicates Dr. prefix and uses Hygieia branding with env-driven links", () => {
    const baseAppointment = {
      patientName: "Juan Dela Cruz",
      doctorName: "Dr. Elena Reyes",
      appointmentDate: new Date("2026-12-28T09:00:00Z"),
      appointmentTime: "9:00 AM",
      appointmentType: "Consultation",
      reason: "Follow-up",
    };

    const scheduledHtml = renderToStaticMarkup(
      <ScheduledAppointmentEmail {...baseAppointment} />
    );
    expect(scheduledHtml).toContain("Dr. Elena Reyes");
    expect(scheduledHtml).not.toContain("Dr. Dr.");
    expect(scheduledHtml).toContain("Hygieia");
    expect(scheduledHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(scheduledHtml).toContain("https://hygieia.example.com/patient");

    const cancelledHtml = renderToStaticMarkup(
      <CancelledAppointmentEmail {...baseAppointment} />
    );
    expect(cancelledHtml).toContain("Dr. Elena Reyes");
    expect(cancelledHtml).not.toContain("Dr. Dr.");
    expect(cancelledHtml).toContain("Hygieia");
    expect(cancelledHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(cancelledHtml).toContain("https://hygieia.example.com/patient");

    const completedHtml = renderToStaticMarkup(
      <CompletedAppointmentEmail {...baseAppointment} />
    );
    expect(completedHtml).toContain("Dr. Elena Reyes");
    expect(completedHtml).not.toContain("Dr. Dr.");
    expect(completedHtml).toContain("Hygieia");
    expect(completedHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(completedHtml).toContain(
      "https://hygieia.example.com/record/billing/patient"
    );

    const referralHtml = renderToStaticMarkup(
      <ReferralEmail
        patientName="Juan Dela Cruz"
        referringDoctorName="Dr. Elena Reyes"
        referredDoctorName="Dr. Daniel Ocampo"
        referredDepartment="Cardiology"
        referralType="Specialist"
        urgency="ROUTINE"
        reasonForReferral="Evaluation"
        referralNumber="REF-001"
      />
    );
    expect(referralHtml).toContain("Dr. Elena Reyes");
    expect(referralHtml).toContain("Dr. Daniel Ocampo");
    expect(referralHtml).not.toContain("Dr. Dr.");
    expect(referralHtml).toContain("Hygieia");
    expect(referralHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(referralHtml).toContain("https://hygieia.example.com/patient");
  });

  it("omits plaintext passwords from welcome emails and links to /sign-in", () => {
    const doctorHtml = renderToStaticMarkup(
      <DoctorWelcomeEmail
        doctorName="Dr. Elena Reyes"
        doctorEmail="elena@hygieia.test"
        adminName="Admin User"
        specialization="Cardiology"
        department="Cardiology"
        licenseNumber="PRC-12345"
        workSchedule={[{ day: "monday", start_time: "08:00", close_time: "17:00" }]}
      />
    );
    expect(doctorHtml).toContain("Dr. Elena Reyes");
    expect(doctorHtml).not.toContain("Dr. Dr.");
    expect(doctorHtml).toContain("Hygieia");
    expect(doctorHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(doctorHtml).not.toMatch(/<strong>Password:<\/strong>/i);
    expect(doctorHtml).toContain("Forgot Password");
    expect(doctorHtml).toContain("https://hygieia.example.com/sign-in");

    const staffHtml = renderToStaticMarkup(
      <StaffWelcomeEmail
        staffName="Maria Santos"
        staffEmail="maria@hygieia.test"
        adminName="Admin User"
        role="NURSE"
        department="Emergency"
        licenseNumber="RN-98765"
        phone="09171234567"
        address="Manila"
      />
    );
    expect(staffHtml).toContain("Hygieia");
    expect(staffHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
    expect(staffHtml).not.toMatch(/<strong>Password:<\/strong>/i);
    expect(staffHtml).toContain("Forgot Password");
    expect(staffHtml).toContain("https://hygieia.example.com/sign-in");
  });

  it("renders HygieiaEmailShell and PaymentReceiptEmail e-SOA receipt with semantic status badge", () => {
    const shellHtml = renderToStaticMarkup(
      <HygieiaEmailShell
        previewText="Preview"
        badgeLabel="Verified"
        badgeTone="brand"
        title="Shell Heading"
      >
        <p>Shell body content</p>
      </HygieiaEmailShell>
    );
    expect(shellHtml).toContain("Hygieia");
    expect(shellHtml).toContain("Verified");
    expect(shellHtml).toContain("Shell Heading");
    expect(shellHtml).toContain("Shell body content");
    expect(shellHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);

    const receiptHtml = renderToStaticMarkup(
      <PaymentReceiptEmail
        patientName="Juan Dela Cruz"
        receiptNumber="ESOA-2026-0042"
        paymentDate={new Date("2026-12-27T10:00:00Z")}
        amountPaid={2500}
        paymentMethod="GCash"
        status="PAID"
        doctorName="Dr. Elena Reyes"
        referenceNumber="PAY-998877"
        items={[
          { label: "Cardiology Consultation", amount: 1500 },
          { label: "ECG Panel", amount: 1000 },
        ]}
      />
    );
    expect(receiptHtml).toContain("Electronic Statement of Account");
    expect(receiptHtml).toContain("ESOA-2026-0042");
    expect(receiptHtml).toContain("PAY-998877");
    expect(receiptHtml).toContain("Dr. Elena Reyes");
    expect(receiptHtml).not.toContain("Dr. Dr.");
    expect(receiptHtml).toContain("Cardiology Consultation");
    expect(receiptHtml).toContain("Paid · e-SOA");
    expect(receiptHtml).toContain("https://hygieia.example.com/record/billing/patient");
    expect(receiptHtml).not.toMatch(/medix|medix-final\.vercel\.app/i);
  });
});

describe("email-service branding and PHI-safe logging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSendMail.mockResolvedValue({ messageId: "msg-1", accepted: [], response: "250 OK" });
  });

  it("sends Hygieia-branded sender headers and subjects without console logs", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await sendAppointmentEmail("patient@hygieia.test", "SCHEDULED", {
      patientName: "Juan",
      doctorName: "Dr. Elena Reyes",
      appointmentDate: new Date("2026-12-28T09:00:00Z"),
      appointmentTime: "9:00 AM",
      appointmentType: "Consultation",
    });

    await sendReferralEmail("patient@hygieia.test", {
      patientName: "Juan",
      referringDoctorName: "Dr. Elena Reyes",
      referredDoctorName: "Dr. Daniel Ocampo",
      referredDepartment: "Cardiology",
      referralType: "Specialist",
      urgency: "ROUTINE",
      reasonForReferral: "Checkup",
      referralNumber: "REF-100",
    });

    await sendDoctorWelcomeEmail("doc@hygieia.test", {
      doctorName: "Dr. Elena Reyes",
      doctorEmail: "doc@hygieia.test",
      adminName: "Admin",
      specialization: "Cardiology",
      department: "Cardiology",
      licenseNumber: "PRC-123",
      workSchedule: [],
    });

    await sendStaffWelcomeEmail("staff@hygieia.test", {
      staffName: "Maria",
      staffEmail: "staff@hygieia.test",
      adminName: "Admin",
      role: "NURSE",
      phone: "09171234567",
      address: "Manila",
    });

    expect(mockSendMail).toHaveBeenCalledTimes(4);
    for (const [payload] of mockSendMail.mock.calls) {
      expect(payload.from).toContain("Hygieia");
      expect(payload.from).not.toMatch(/medix/i);
      expect(payload.subject).not.toMatch(/medix|credentials/i);
    }
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    logSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("uses logServerError on transport failure instead of console.error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockSendMail.mockRejectedValueOnce(new Error("SMTP down"));

    const result = await sendAppointmentEmail("patient@hygieia.test", "SCHEDULED", {
      patientName: "Juan",
      doctorName: "Dr. Elena Reyes",
      appointmentDate: new Date("2026-12-28T09:00:00Z"),
      appointmentTime: "9:00 AM",
      appointmentType: "Consultation",
    });

    expect(result.success).toBe(false);
    expect(mockLogServerError).toHaveBeenCalledWith(
      "email.sendAppointmentEmail",
      expect.any(Error)
    );
    expect(errorSpy).not.toHaveBeenCalled();

    errorSpy.mockRestore();
  });
});
