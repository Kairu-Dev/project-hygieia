import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockGetRole,
  mockNotFound,
  mockRedirect,
  mockGetDoctorById,
  mockGetAppointment,
  mockGetPaymentById,
  mockGetPaymentByAppointmentId,
  mockTransaction,
  mockTx,
  mockDb,
} = vi.hoisted(() => {
  const mockNotFound = vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  const mockRedirect = vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
  const mockTx = {
    appointment: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  };
  const mockTransaction = vi.fn(async (fn: (tx: typeof mockTx) => unknown) =>
    fn(mockTx)
  );
  const mockDb = {
    $transaction: mockTransaction,
    appointment: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  };
  return {
    mockAuth: vi.fn(),
    mockGetRole: vi.fn(),
    mockNotFound,
    mockRedirect,
    mockGetDoctorById: vi.fn(),
    mockGetAppointment: vi.fn(),
    mockGetPaymentById: vi.fn(),
    mockGetPaymentByAppointmentId: vi.fn(),
    mockTransaction,
    mockTx,
    mockDb,
  };
});

vi.mock("next/navigation", () => ({
  notFound: () => mockNotFound(),
  redirect: (url: string) => mockRedirect(url),
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/utils/roles", () => ({
  getRole: () => mockGetRole(),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

vi.mock("@/utils/services/doctor", () => ({
  getDoctorById: (...args: unknown[]) => mockGetDoctorById(...args),
}));

vi.mock("@/utils/services/appointment", () => ({
  getAppointmentWithMedicalRecordsById: (...args: unknown[]) =>
    mockGetAppointment(...args),
}));

vi.mock("@/utils/services/medical", () => ({
  getPatientClinicalOverview: vi.fn(),
}));

vi.mock("@/utils/services/payment-fetch", () => ({
  getPaymentById: (...args: unknown[]) => mockGetPaymentById(...args),
  getPaymentByAppointmentId: (...args: unknown[]) =>
    mockGetPaymentByAppointmentId(...args),
}));

vi.mock("@/utils/services/cashier", async () => {
  const { calculateEsoaBreakdown } = await import("@/lib/esoa");
  return {
    getPaymentEsoaById: async (paymentId: number) => {
      const res = await mockGetPaymentById(String(paymentId));
      if (!res?.success || !res.data) return null;
      const p = res.data;
      const gross = p.total_amount ?? 0;
      return {
        id: p.id,
        appointment_id: p.appointment_id,
        patient_id: p.patient_id,
        patient_name: `${p.patient?.first_name ?? ""} ${p.patient?.last_name ?? ""}`.trim(),
        patient_address: p.patient?.address ?? "",
        bill_date: (p.bill_date instanceof Date ? p.bill_date : new Date(p.bill_date)).toISOString(),
        payment_date: p.payment_date
          ? (p.payment_date instanceof Date ? p.payment_date : new Date(p.payment_date)).toISOString()
          : null,
        receipt_number: p.receipt_number,
        soa_number: p.soa_number ?? null,
        status: p.status,
        discount_type: p.discount_type ?? "NONE",
        discount: p.discount ?? 0,
        osca_pwd_id: null,
        vat_exempt_amount: 0,
        philhealth_amount: 0,
        hmo_provider: null,
        hmo_loa_number: null,
        hmo_covered_amount: 0,
        total_amount: gross,
        amount_paid: p.amount_paid ?? 0,
        bills: [],
        tenders: [],
        breakdown: calculateEsoaBreakdown({
          grossAmount: gross,
          discountType: "NONE",
          amountPaid: p.amount_paid ?? 0,
        }),
      };
    },
  };
});

vi.mock("@/components/available-doctor", () => ({
  availableDays: () => "Mon–Sun",
}));
vi.mock("@/components/doc-rating-container", () => ({
  default: () => <div data-testid="doc-ratings" />,
}));
vi.mock("@/components/profile-image", () => ({
  ProfileImage: () => <div data-testid="profile-img" />,
}));
vi.mock("@/components/tables/recent-appointments", () => ({
  default: () => <div data-testid="recent-appts" />,
}));
vi.mock("@/components/billing-actions", () => ({
  default: () => <div data-testid="billing-actions" />,
}));
vi.mock("@/components/appointment/appointment-quick-links", () => ({
  default: () => <div data-testid="quick-links" />,
}));
vi.mock("@/components/appointment/patient-details-card", () => ({
  PatientDetailsCard: () => <div data-testid="patient-details" />,
}));
vi.mock("@/components/appointment/chart-container", () => ({
  default: () => <div data-testid="chart-container" />,
}));

import DoctorProfile from "@/app/(protected)/record/doctors/[id]/page";
import AppointmentDetailsPage from "@/app/(protected)/record/appointments/[id]/page";
import PaymentDetailsPage from "@/app/(protected)/record/payments/[id]/page";
import { createNewAppointment } from "@/app/actions/appointment";

// 07-full-functional-e2e-coverage: Task 5.2 chaos & edge-case regressions
describe("07-full-functional-e2e-coverage: chaos & edge-case regressions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      userId: "patient_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    mockGetRole.mockResolvedValue("patient");
    mockTransaction.mockImplementation(async (fn) => fn(mockTx));
  });

  it("calls notFound() on /record/doctors/[id] when doctor does not exist", async () => {
    mockGetDoctorById.mockResolvedValue({ data: null, totalAppointment: 0 });

    await expect(
      DoctorProfile({ params: Promise.resolve({ id: "nonexistent-doc" }) })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });

  it("falls back to summary view when /record/appointments/[id] receives an unknown ?category", async () => {
    mockGetRole.mockResolvedValue("admin");
    mockGetAppointment.mockResolvedValue({
      data: {
        id: 42,
        patient_id: "patient_1",
        doctor_id: "doctor_1",
        appointment_date: new Date("2026-12-28T00:00:00.000Z"),
        time: "10:00 AM",
        status: "SCHEDULED",
        note: "Test",
        patient: {
          first_name: "E2E",
          last_name: "Patient",
          gender: "FEMALE",
          date_of_birth: new Date("1995-05-15T00:00:00.000Z"),
          blood_group: "O+",
          allergies: "None",
          medical_conditions: "None",
        },
      },
    });

    render(
      await AppointmentDetailsPage({
        params: Promise.resolve({ id: "42" }),
        searchParams: Promise.resolve({ category: "bogus-tab" }),
      })
    );

    expect(
      screen.getByRole("tablist", { name: /encounter workspace sections/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /summary/i })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });

  it("rejects malformed payment id like '12abc' with notFound() and enforces patient ownership", async () => {
    await expect(
      PaymentDetailsPage({
        params: Promise.resolve({ id: "12abc" }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockGetPaymentById).not.toHaveBeenCalled();

    mockGetPaymentById.mockResolvedValue({
      success: true,
      data: {
        id: 99,
        patient_id: "other_patient",
        appointment_id: 77,
        receipt_number: 1001,
        bill_date: new Date("2026-12-28T00:00:00.000Z"),
        payment_date: new Date("2026-12-28T00:00:00.000Z"),
        total_amount: 500,
        discount: 0,
        amount_paid: 0,
        payment_method: "CASH",
        status: "UNPAID",
        patient: {
          id: "other_patient",
          first_name: "Other",
          last_name: "Patient",
          gender: "MALE",
          phone: "+639171234567",
        },
        bills: [],
      },
    });

    await expect(
      PaymentDetailsPage({
        params: Promise.resolve({ id: "99" }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow("NEXT_REDIRECT:/patient");
  });

  it("blocks duplicate active timeslots in createNewAppointment", async () => {
    mockTx.appointment.findFirst.mockResolvedValue({ id: 501 });

    const res = await createNewAppointment({
      patient_id: "patient_1",
      doctor_id: "doc_1",
      type: "General Consultation",
      appointment_date: "2026-12-29",
      time: "10:00 AM",
      note: "[E2E] Duplicate slot attempt",
    });

    expect(res.success).toBe(false);
    expect(res.msg).toMatch(/already booked/i);
    expect(mockTx.appointment.create).not.toHaveBeenCalled();
    expect(mockDb.appointment.create).not.toHaveBeenCalled();
  });

  it("allows booking when the timeslot is open", async () => {
    mockTx.appointment.findFirst.mockResolvedValue(null);
    mockTx.appointment.create.mockResolvedValue({ id: 502 });

    const res = await createNewAppointment({
      patient_id: "patient_1",
      doctor_id: "doc_1",
      type: "General Consultation",
      appointment_date: "2026-12-29",
      time: "10:30 AM",
      note: "[E2E] Open slot",
    });

    expect(res.success).toBe(true);
    expect(mockTx.appointment.create).toHaveBeenCalledTimes(1);
    expect(mockTransaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: "Serializable",
    });
  });

  // 07-full-functional-e2e-coverage: Serializable write-conflict (P2034) maps to already-booked response
  it("maps Serializable transaction conflict (P2034) to an already-booked response", async () => {
    mockTransaction.mockRejectedValueOnce({ code: "P2034" });

    const res = await createNewAppointment({
      patient_id: "patient_1",
      doctor_id: "doc_1",
      type: "General Consultation",
      appointment_date: "2026-12-29",
      time: "10:30 AM",
      note: "[E2E] Concurrent race conflict",
    });

    expect(res.success).toBe(false);
    expect(res.msg).toMatch(/already booked/i);
  });

  // 09-dead-code-email-and-ui-polish-pre-rehaul: guard zero-total discount division
  it("omits discount percentage badge when payment total_amount is 0", async () => {
    mockAuth.mockResolvedValue({ userId: "pat_1" });
    mockGetRole.mockResolvedValue("patient");
    mockGetPaymentById.mockResolvedValue({
      success: true,
      data: {
        id: 1,
        appointment_id: 10,
        patient_id: "pat_1",
        receipt_number: 1001,
        bill_date: new Date("2026-12-01"),
        payment_date: new Date("2026-12-01"),
        payment_method: "CASH",
        status: "UNPAID",
        total_amount: 0,
        discount: 50,
        amount_paid: 0,
        bills: [],
        patient: {
          id: "pat_1",
          first_name: "Juan",
          last_name: "Dela Cruz",
          gender: "MALE",
          phone: "09171234567",
          img: null,
          colorCode: null,
        },
      },
    });

    const { default: PaymentDetailsPage } = await import(
      "@/app/(protected)/record/payments/[id]/page"
    );
    const { container } = render(
      await PaymentDetailsPage({
        params: Promise.resolve({ id: "1" }),
        searchParams: Promise.resolve({}),
      })
    );
    expect(container.textContent).not.toContain("Infinity%");
    expect(container.textContent).not.toContain("NaN%");
  });
});
