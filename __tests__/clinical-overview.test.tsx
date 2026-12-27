import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="line-chart">{children}</div>
  ),
  AreaChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="area-chart">{children}</div>
  ),
  ReferenceArea: ({
    y1,
    y2,
  }: {
    y1?: number | string;
    y2?: number | string;
  }) => <div data-testid="reference-area" data-y1={y1} data-y2={y2} />,
  ReferenceDot: () => <div data-testid="reference-dot" />,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Legend: () => null,
  Bar: () => null,
  Cell: () => null,
  Line: () => null,
  Area: () => null,
}));

import { ClinicalOverview } from "@/components/clinical/clinical-overview";

describe("ASCLEPIUS ClinicalOverview 90-second review window", () => {
  it("renders patient strip, banded vitals charts with alerts, 2D body systems toggle, lab indicators, and 24h Rx schedule", () => {
    render(
      <ClinicalOverview
        patient={{
          name: "Maria Santos",
          gender: "FEMALE",
          dateOfBirth: "1988-05-14",
          bloodGroup: "O+",
          allergies: "Penicillin, Peanuts",
          medicalConditions: "Hypertension",
          lastVisit: "Apr 2, 2026",
        }}
        overview={{
          bpData: [{ label: "Apr 2", systolic: 148, diastolic: 94 }],
          averageBP: "148.0/94.0 mmHg",
          heartRateData: [{ label: "Apr 2", value1: 108, value2: 112 }],
          averageHeartRate: "108.0-112.0 bpm",
          spo2Data: [{ label: "Apr 2", spo2: 91 }],
          averageSpO2: "91.0%",
          latestVital: {
            systolic: 148,
            diastolic: 94,
            heartRate: "108-112",
            oxygen_saturation: 91,
            respiratory_rate: 20,
            body_temperature: 37.1,
            weight: 68,
            height: 162,
            recordedAt: "Apr 2, 2026",
          },
          labs: [
            {
              id: 1,
              name: "HbA1c",
              result: "7.2%",
              status: "ABNORMAL",
              test_date: "2026-04-01T00:00:00.000Z",
            },
          ],
          prescriptionSources: [
            "Metformin 500mg BID",
            "Vitamin D drops",
          ],
          followUpNotes: ["Recheck BP in 2 weeks"],
          nextAppointment: {
            id: 55,
            date: "Apr 16, 2026",
            time: "10:00 AM",
            type: "Follow-up",
            status: "SCHEDULED",
            doctorName: "Dr. Elena Cruz",
            doctorSpecialization: "Cardiology",
          },
        }}
      />
    );

    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    expect(screen.getAllByText("Penicillin").length).toBeGreaterThan(0);
    expect(screen.getByText("Hypertensive")).toBeInTheDocument();
    expect(screen.getByText("Caution")).toBeInTheDocument();
    expect(screen.getAllByTestId("reference-area").length).toBeGreaterThan(0);
    expect(screen.getByText("HbA1c")).toBeInTheDocument();
    expect(screen.getByText("Out of Range")).toBeInTheDocument();
    expect(screen.getByText("Metformin")).toBeInTheDocument();
    expect(screen.getByText("As Directed")).toBeInTheDocument();
    expect(screen.getByText("Dr. Elena Cruz")).toBeInTheDocument();

    const listToggle = screen.getByRole("button", { name: /List Overview/i });
    fireEvent.click(listToggle);
    expect(screen.getByText("Cardiovascular")).toBeInTheDocument();
    expect(screen.getByText("Respiratory")).toBeInTheDocument();
  });

  it("renders graceful empty states with zero NaN when no vitals, labs, or prescriptions exist", () => {
    render(
      <ClinicalOverview
        patient={{
          name: "New Patient",
          gender: "MALE",
          dateOfBirth: "1995-01-10",
          bloodGroup: null,
          allergies: null,
          medicalConditions: null,
          lastVisit: null,
        }}
        overview={{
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
        }}
      />
    );

    expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
    expect(screen.getByText(/No lab results recorded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No active prescriptions recorded/i)).toBeInTheDocument();
  });
});
