import React from "react";
import { render, screen } from "@testing-library/react";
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
  ReferenceArea: () => <div data-testid="reference-area" />,
  RadialBarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="radial-bar-chart">{children}</div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: ({ allowDecimals }: { allowDecimals?: boolean }) => (
    <div data-testid="y-axis" data-allow-decimals={String(allowDecimals)} />
  ),
  Tooltip: () => null,
  Legend: () => null,
  Bar: ({ dataKey, fill }: { dataKey: string; fill: string }) => (
    <div data-testid={`bar-${dataKey}`} data-fill={fill} />
  ),
  Cell: () => null,
  Line: () => null,
  Area: () => null,
  RadialBar: () => null,
  Pie: () => null,
}));

vi.mock("@/utils/roles", () => ({
  checkRole: vi.fn().mockResolvedValue(true),
}));

import { Table } from "@/components/tables/table";
import { AppointmentChart } from "@/components/charts/appointment-chart";
import { StatSummary } from "@/components/charts/stat-summary";
import { RatingChart } from "@/components/charts/doc-rating-chart";
import { RatingList } from "@/components/rating-list";
import BloodPressureChart from "@/components/appointment/blood-pressure-chart";
import { HeartRateChart } from "@/components/appointment/heart-rate-chart";
import { SpO2ThresholdChart } from "@/components/clinical/spo2-threshold-chart";

describe("Clinical tables and charts", () => {
  it("renders Table empty state spanning all columns", () => {
    render(
      <Table
        columns={[
          { header: "Patient", key: "patient" },
          { header: "Date", key: "date" },
          { header: "Status", key: "status" },
        ]}
        data={[]}
        renderRow={() => null}
      />
    );

    const emptyCell = screen.getByText("No records found");
    expect(emptyCell).toHaveAttribute("colspan", "3");
  });

  it("uses CSS custom properties for AppointmentChart series fills", () => {
    render(
      <AppointmentChart
        data={[
          { name: "Jan", appointment: 12, completed: 8 },
          { name: "Feb", appointment: 15, completed: 10 },
        ]}
      />
    );

    expect(screen.getByTestId("bar-appointment")).toHaveAttribute("data-fill", "var(--primary)");
    expect(screen.getByTestId("bar-completed")).toHaveAttribute("data-fill", "var(--status-success)");
    expect(screen.getByTestId("y-axis")).toHaveAttribute("data-allow-decimals", "false");
  });

  it("formats equal min/max heart-rate readings as a single bpm value", () => {
    const { rerender } = render(
      <HeartRateChart
        average="74 bpm"
        data={[{ label: "Apr 1", value1: 74, value2: 74 }]}
      />
    );
    expect(screen.getAllByText("74 bpm").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("74–74 bpm")).not.toBeInTheDocument();

    rerender(
      <HeartRateChart
        average="74.0-77.0 bpm"
        data={[{ label: "Apr 1", value1: 74, value2: 78 }]}
      />
    );
    expect(screen.getAllByText("74–78 bpm").length).toBeGreaterThanOrEqual(2);
  });

  it("renders StatSummary counts and percentages with semantic link", () => {
    render(
      <StatSummary
        data={{ PENDING: 2, SCHEDULED: 3, COMPLETED: 5 }}
        total={10}
      />
    );

    expect(screen.getByText("Active (50%)")).toBeInTheDocument();
    expect(screen.getByText("Completed (50%)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see details/i })).toHaveAttribute(
      "href",
      "/record/appointments"
    );
  });

  it("renders RatingChart and RatingList cleanly", () => {
    render(<RatingChart totalRatings={14} averageRating={4.5} />);
    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(screen.getByText(/Rated by 14 patients/i)).toBeInTheDocument();

    const { rerender } = render(<RatingList data={[]} />);
    expect(screen.getByText("No reviews yet")).toBeInTheDocument();

    rerender(
      <RatingList
        data={[
          {
            id: 1,
            rating: 5,
            created_at: "2026-01-15T00:00:00.000Z",
            patient: { first_name: "Ana", last_name: "Reyes" },
          },
        ]}
      />
    );
    expect(screen.getByText("Ana Reyes")).toBeInTheDocument();
    expect(screen.getByText("5.0")).toBeInTheDocument();
  });

  it("renders BloodPressureChart in mmHg and SpO2ThresholdChart with threshold bands", () => {
    render(
      <>
        <BloodPressureChart
          data={[{ label: "Apr 1", systolic: 118, diastolic: 76 }]}
          average="118.0/76.0 mmHg"
        />
        <SpO2ThresholdChart
          data={[{ label: "Apr 1", spo2: 97 }]}
          average="97.0%"
        />
      </>
    );

    expect(screen.getAllByText(/mmHg/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/mg\/dL/)).not.toBeInTheDocument();
    expect(screen.getByText("Healthy")).toBeInTheDocument();
    expect(screen.getAllByTestId("reference-area").length).toBeGreaterThan(0);
  });
});
