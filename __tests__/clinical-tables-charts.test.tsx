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
  RadialBarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="radial-bar-chart">{children}</div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Legend: () => null,
  Bar: ({ dataKey, fill }: { dataKey: string; fill: string }) => (
    <div data-testid={`bar-${dataKey}`} data-fill={fill} />
  ),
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
});
