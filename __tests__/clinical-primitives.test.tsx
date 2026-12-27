import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Users } from "lucide-react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/record/appointments",
  useSearchParams: () => new URLSearchParams(""),
}));

import StatCard from "@/components/stat-card";
import AppointmentStatusIndicator from "@/components/appointment-status-indicator";
import AppointmentPriorityIndicator from "@/components/AppointmentPriorityIndicator";
import { NoDataFound } from "@/components/no-data-found";
import { Pagination } from "@/components/pagination";
import { ProfileImage } from "@/components/profile-image";

describe("Clinical dashboard and status primitives", () => {
  it("renders StatCard with tabular clinical numerals and visible link", () => {
    render(
      <StatCard
        title="Patients"
        icon={Users}
        note="Total registered patients"
        value={1248}
        link="/record/patients"
      />
    );

    const link = screen.getByRole("link", { name: /see details for patients/i });
    expect(link).toHaveAttribute("href", "/record/patients");
    expect(screen.getByText("1,248")).toHaveClass("font-clinical");
    expect(screen.getByText("Total registered patients")).toBeInTheDocument();
  });

  it("renders semantic status indicators for every AppointmentStatus", () => {
    const statuses = [
      { status: "PENDING" as const, label: "Pending" },
      { status: "SCHEDULED" as const, label: "Scheduled" },
      { status: "CHECKED_IN" as const, label: "Checked In" },
      { status: "IN_CONSULTATION" as const, label: "In Consultation" },
      { status: "COMPLETED" as const, label: "Completed" },
      { status: "CANCELLED" as const, label: "Cancelled" },
      { status: "NO_SHOW" as const, label: "No Show" },
    ];

    const { rerender } = render(<AppointmentStatusIndicator status="PENDING" />);
    for (const { status, label } of statuses) {
      rerender(<AppointmentStatusIndicator status={status} />);
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("renders priority indicator with accessible progressbar and override badge", () => {
    render(
      <AppointmentPriorityIndicator
        priorityLevel="EMERGENCY"
        priorityScore={92}
        priorityOverride={true}
      />
    );

    expect(screen.getByText("Emergency")).toBeInTheDocument();
    expect(screen.getByText("Override")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /priority score 92/i })).toHaveAttribute(
      "aria-valuenow",
      "92"
    );
  });

  it("renders NoDataFound fallback and custom note", () => {
    const { rerender } = render(<NoDataFound />);
    expect(screen.getByText("No records found")).toBeInTheDocument();

    rerender(<NoDataFound note="No matching appointments" />);
    expect(screen.getByText("No matching appointments")).toBeInTheDocument();
  });

  it("renders Pagination range cleanly and hides when totalRecords is zero", () => {
    const { container, rerender } = render(
      <Pagination totalRecords={0} currentPage={1} totalPages={0} limit={10} />
    );
    expect(container.firstChild).toBeNull();

    rerender(<Pagination totalRecords={25} currentPage={2} totalPages={3} limit={10} />);
    expect(screen.getByText(/Showing 11–20 of 25/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("renders ProfileImage initials when no URL is supplied", () => {
    render(<ProfileImage name="Kyle Soliman" />);
    expect(screen.getByText("KS")).toBeInTheDocument();
  });
});
