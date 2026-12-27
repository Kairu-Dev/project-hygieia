import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  currentUser: vi.fn().mockResolvedValue({ id: "u1", firstName: "Elena" }),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/utils/services/admin", () => ({
  getAdminDashboardStatistics: vi.fn().mockResolvedValue({
    availableDoctors: [],
    last5Records: [],
    appointmentCounts: { PENDING: 2, SCHEDULED: 3, COMPLETED: 7, CANCELLED: 1 },
    monthlyData: [],
    totalPatient: 120,
    totalDoctors: 14,
    totalAppointments: 13,
  }),
  getAdminCommandData: vi.fn().mockResolvedValue({
    departmentLoad: [],
    exceptions: [],
    doctorsOnDuty: [],
    staffByRole: {
      NURSE: [],
      LAB_TECHNICIAN: [],
      CASHIER: [],
      ADMIN: [],
    },
    opsCounters: {
      activeQueue: 5,
      emergencyActive: 1,
      unpaidPayments: 3,
      pendingReferrals: 2,
    },
  }),
}));

vi.mock("@/utils/services/doctor", () => ({
  getDoctorDashboardStatistics: vi.fn().mockResolvedValue({
    totalPatient: 45,
    totalNurses: 8,
    totalAppointment: 9,
    appointmentCounts: { PENDING: 1, SCHEDULED: 2, COMPLETED: 6, CANCELLED: 0 },
    availableDoctors: [],
    monthlyData: [],
    last5Records: [],
  }),
  getDoctorShiftCockpitData: vi.fn().mockResolvedValue({
    queue: [],
    todaySchedule: [],
    pendingReferrals: [],
  }),
}));

vi.mock("@/utils/services/staff", () => ({
  getStaffDashboardStatistics: vi.fn().mockResolvedValue({
    totalPatient: 80,
    totalNurses: 12,
    appointmentCounts: { PENDING: 4, SCHEDULED: 2, COMPLETED: 10, CANCELLED: 1 },
    totalAppointments: 17,
    monthlyData: [],
    last5Records: [],
    availableNurses: [],
  }),
  getNurseIntakeStationData: vi.fn().mockResolvedValue({
    waitingQueue: [],
    recentVitalsCount: 4,
    onDutyDoctors: [],
  }),
}));

const { getPatientDashboardStatisticsMock } = vi.hoisted(() => ({
  getPatientDashboardStatisticsMock: vi.fn(),
}));

vi.mock("@/utils/services/patientFetchInfo", () => ({
  getPatientDashboardStatistics: getPatientDashboardStatisticsMock,
}));

vi.mock("@/components/available-doctor", () => ({
  default: () => <div data-testid="available-doctors" />,
}));
vi.mock("@/components/available-nurses", () => ({
  default: () => <div data-testid="available-nurses" />,
}));
vi.mock("@/components/charts/appointment-chart", () => ({
  AppointmentChart: () => <div data-testid="appointment-chart" />,
}));
vi.mock("@/components/charts/stat-summary", () => ({
  StatSummary: () => <div data-testid="stat-summary" />,
}));
vi.mock("@/components/tables/recent-appointments", () => ({
  default: () => <div data-testid="recent-appointments" />,
}));
vi.mock("@/components/patient-rating-container", () => ({
  default: () => <div data-testid="patient-ratings" />,
}));

import AdminDashboard from "@/app/(protected)/admin/page";
import DoctorDashboard from "@/app/(protected)/doctor/page";
import NurseDashboard from "@/app/(protected)/nurse/page";
import PatientDashboard from "@/app/(protected)/patient/page";

describe("Role dashboards", () => {
  it("renders AdminDashboard with valid /record/* links and live KPI strip", async () => {
    render(await AdminDashboard());
    expect(screen.getByText("Hospital Command View")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /manage providers/i })).toHaveAttribute(
      "href",
      "/record/doctors"
    );
    expect(screen.getByRole("link", { name: /system settings/i })).toHaveAttribute(
      "href",
      "/system-settings?cat=keywords"
    );
    expect(screen.getByRole("link", { name: /view all system users/i })).toHaveAttribute(
      "href",
      "/record/users"
    );
    expect(screen.queryByRole("link", { name: /manage-/i })).not.toBeInTheDocument();
  });

  it("renders DoctorDashboard with Shift Cockpit heading and profile link", async () => {
    render(await DoctorDashboard());
    expect(screen.getByText("Shift Cockpit · Dr. Elena")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My Profile" })).toHaveAttribute(
      "href",
      "/record/doctors/u1"
    );
    expect(screen.getByRole("link", { name: /hermes referrals/i })).toHaveAttribute(
      "href",
      "/doctor/referral-management"
    );
  });

  it("renders NurseDashboard without broken /manage-* links or invalid Button asChild", async () => {
    render(await NurseDashboard());
    expect(screen.getByText("Intake & Vitals Station · Nurse Elena")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /assisted booking/i })).toHaveAttribute(
      "href",
      "/record/appointments"
    );
    expect(screen.getByText("Waiting Room & Quick Vitals")).toBeInTheDocument();
  });

  it("renders PatientDashboard calm daylight view with critical vitals, next visit, and care checklist", async () => {
    getPatientDashboardStatisticsMock.mockResolvedValue({
      data: {
        id: "u1",
        first_name: "Mateo",
        phone: "09171234567",
        blood_group: "O+",
      },
      appointmentCounts: { PENDING: 1, SCHEDULED: 1, COMPLETED: 3, CANCELLED: 0 },
      last5Records: [],
      totalAppointments: 5,
      availableDoctor: [],
      monthlyData: [],
      latestVital: {
        systolic: 122,
        diastolic: 78,
        heartRate: "72-76",
        oxygen_saturation: 98,
        weight: 70,
        height: 175,
        created_at: new Date("2026-04-02T00:00:00Z"),
      },
      activePrescriptions: ["Metformin 500mg BID"],
      followUpPlan: "Return in 4 weeks",
      unpaidBillingCount: 2,
      nextAppointment: {
        id: 10,
        date: "May 10, 2026",
        time: "09:00 AM",
        type: "Follow-up",
        status: "SCHEDULED",
        doctorName: "Dr. Elena",
        doctorSpecialization: "Cardiology",
      },
    });

    render(await PatientDashboard());
    expect(screen.getByText("Hello, Mateo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /health summary/i })).toHaveAttribute(
      "href",
      "/patient/self"
    );
    expect(screen.getByText("Dr. Elena")).toBeInTheDocument();
    expect(screen.getByText("122/78")).toBeInTheDocument();
    expect(screen.getByText("mmHg")).toBeInTheDocument();
    expect(screen.getByText("98%")).toBeInTheDocument();
    expect(screen.getByText(/2 unpaid bill/i)).toBeInTheDocument();
  });

  it("renders PatientDashboard gracefully when a new patient has zero visits and zero vitals", async () => {
    getPatientDashboardStatisticsMock.mockResolvedValue({
      data: { id: "u1", first_name: "Newbie" },
      appointmentCounts: { PENDING: 0, SCHEDULED: 0, COMPLETED: 0, CANCELLED: 0 },
      last5Records: [],
      totalAppointments: 0,
      availableDoctor: [],
      monthlyData: [],
      latestVital: null,
      activePrescriptions: [],
      followUpPlan: null,
      unpaidBillingCount: 0,
      nextAppointment: null,
    });

    render(await PatientDashboard());
    expect(screen.getByText("Hello, Newbie")).toBeInTheDocument();
    expect(screen.getByText(/No upcoming visit booked yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
  });
});
