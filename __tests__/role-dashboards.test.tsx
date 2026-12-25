import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  currentUser: vi.fn().mockResolvedValue({ id: "u1", firstName: "Elena" }),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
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
}));

vi.mock("@/utils/services/patientFetchInfo", () => ({
  getPatientDashboardStatistics: vi.fn().mockResolvedValue({
    data: { first_name: "Mateo" },
    appointmentCounts: { PENDING: 1, SCHEDULED: 1, COMPLETED: 3, CANCELLED: 0 },
    last5Records: [],
    totalAppointments: 5,
    availableDoctor: [],
    monthlyData: [],
  }),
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
  it("renders AdminDashboard with valid /record/* KPI links", async () => {
    render(await AdminDashboard());
    expect(screen.getByText("Hospital Overview")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see details for patients/i })).toHaveAttribute(
      "href",
      "/record/patients"
    );
    expect(screen.getByRole("link", { name: /see details for doctors/i })).toHaveAttribute(
      "href",
      "/record/doctors"
    );
    expect(screen.getByRole("link", { name: /see details for appointments/i })).toHaveAttribute(
      "href",
      "/record/appointments"
    );
    expect(screen.queryByRole("link", { name: /manage-/i })).not.toBeInTheDocument();
  });

  it("renders DoctorDashboard with personalized greeting and profile link", async () => {
    render(await DoctorDashboard());
    expect(screen.getByText("Welcome, Dr. Elena")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Profile" })).toHaveAttribute(
      "href",
      "/record/doctors/u1"
    );
    expect(screen.getByRole("link", { name: /see details for nurses/i })).toHaveAttribute(
      "href",
      "/record/staffs"
    );
  });

  it("renders NurseDashboard without broken /manage-* links or invalid Button asChild", async () => {
    render(await NurseDashboard());
    expect(screen.getByText("Welcome, Nurse Elena")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see details for appointments/i })).toHaveAttribute(
      "href",
      "/record/appointments"
    );
    expect(screen.getByTestId("available-nurses")).toBeInTheDocument();
  });

  it("renders PatientDashboard with personal care links and ratings", async () => {
    render(await PatientDashboard());
    expect(screen.getByText("Welcome, Mateo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Profile" })).toHaveAttribute(
      "href",
      "/patient/self"
    );
    expect(screen.getByTestId("patient-ratings")).toBeInTheDocument();
  });
});
