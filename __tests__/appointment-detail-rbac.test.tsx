import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockGetRole,
  mockCheckRole,
  mockGetAppointment,
  mockGetOverview,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockGetRole: vi.fn(),
  mockCheckRole: vi.fn(),
  mockGetAppointment: vi.fn(),
  mockGetOverview: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/utils/roles", () => ({
  getRole: () => mockGetRole(),
  checkRole: (...args: unknown[]) => mockCheckRole(...args),
}));

vi.mock("@/utils/services/appointment", () => ({
  getAppointmentWithMedicalRecordsById: (...args: unknown[]) =>
    mockGetAppointment(...args),
}));

vi.mock("@/utils/services/medical", () => ({
  getPatientClinicalOverview: (...args: unknown[]) => mockGetOverview(...args),
}));

vi.mock("@/components/appointment/appointment-quick-links", () => ({
  default: () => <div data-testid="quick-links">Quick Links</div>,
}));

vi.mock("@/components/appointment/patient-details-card", () => ({
  PatientDetailsCard: () => <div data-testid="patient-details" />,
}));

vi.mock("@/components/clinical/clinical-overview", () => ({
  ClinicalOverview: () => <div data-testid="clinical-overview" />,
}));

vi.mock("@/components/appointment/chart-container", () => ({
  default: () => <div data-testid="chart-container" />,
}));

vi.mock("@/components/appointment/appointment-details", () => ({
  AppointmentDetails: () => <div data-testid="appointment-details" />,
}));

vi.mock("@/components/appointment/vital-signs", () => ({
  VitalSigns: () => <div data-testid="vital-signs" />,
}));

vi.mock("@/components/appointment/diagnosis-container", () => ({
  DiagnosisContainer: () => <div data-testid="diagnosis-container" />,
}));

vi.mock("@/components/appointment/bills-container", () => ({
  BillsContainer: () => <div data-testid="bills-container" />,
}));

vi.mock("@/components/medical-history-container", () => ({
  default: () => <div data-testid="medical-history" />,
}));

vi.mock("@/components/appointment/payment-container", () => ({
  PaymentsContainer: () => <div data-testid="payments-container" />,
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: vi.fn(),
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

import AppointmentDetailsPage from "@/app/(protected)/record/appointments/[id]/page";

describe("07-full-functional-e2e-coverage: AppointmentDetailsPage clinical overview RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ userId: "user_staff_1" });
    mockGetAppointment.mockResolvedValue({
      data: {
        id: 42,
        patient_id: "patient_1",
        doctor_id: "doctor_1",
        appointment_date: new Date("2026-12-28T00:00:00.000Z"),
        time: "10:00 AM",
        status: "SCHEDULED",
        note: "Test note",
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
    mockGetOverview.mockResolvedValue({
      bpData: [],
      averageBP: "—",
      heartRateData: [],
      averageHeartRate: "—",
      spo2Data: [],
      averageSpO2: "—",
      latestVital: null,
      labs: [],
      prescriptionSources: [],
      followUpNotes: [],
      nextAppointment: null,
    });
  });

  it.each(["lab_technician", "cashier"])(
    "does not invoke getPatientClinicalOverview or crash for %s on ?category=overview",
    async (role) => {
      mockGetRole.mockResolvedValue(role);
      render(
        await AppointmentDetailsPage({
          params: Promise.resolve({ id: "42" }),
          searchParams: Promise.resolve({ category: "overview" }),
        })
      );

      expect(mockGetOverview).not.toHaveBeenCalled();
      expect(screen.queryByTestId("clinical-overview")).not.toBeInTheDocument();
      expect(
        screen.getByRole("tablist", { name: /encounter workspace sections/i })
      ).toBeInTheDocument();
    }
  );

  it("renders ClinicalOverview for doctor on ?category=overview", async () => {
    mockGetRole.mockResolvedValue("doctor");
    render(
      await AppointmentDetailsPage({
        params: Promise.resolve({ id: "42" }),
        searchParams: Promise.resolve({ category: "overview" }),
      })
    );

    expect(mockGetOverview).toHaveBeenCalledWith("patient_1");
    expect(screen.getByTestId("clinical-overview")).toBeInTheDocument();
  });

  it.each(["lab_technician", "cashier"])(
    "blocks vitals and diagnosis panels for %s even when requested via query param",
    async (role) => {
      mockGetRole.mockResolvedValue(role);
      const { unmount } = render(
        await AppointmentDetailsPage({
          params: Promise.resolve({ id: "42" }),
          searchParams: Promise.resolve({ category: "vitals" }),
        })
      );
      expect(screen.queryByTestId("vital-signs")).not.toBeInTheDocument();
      expect(screen.queryByTestId("chart-container")).not.toBeInTheDocument();
      unmount();

      render(
        await AppointmentDetailsPage({
          params: Promise.resolve({ id: "42" }),
          searchParams: Promise.resolve({ category: "diagnosis" }),
        })
      );
      expect(screen.queryByTestId("diagnosis-container")).not.toBeInTheDocument();
      expect(screen.queryByTestId("medical-history")).not.toBeInTheDocument();
    }
  );
});
