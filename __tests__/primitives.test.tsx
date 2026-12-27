import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  BentoPanel,
  DataTableShell,
  EmptyState,
  KeyValueGrid,
  KpiStrip,
  PageHeader,
  StatusBadge,
  UserCell,
  WorkspaceTabs,
} from "@/components/primitives";

describe("Clinical UI primitives", () => {
  it("renders PageHeader with display title, subtitle, badge, and actions", () => {
    render(
      <PageHeader
        title="Lab Workspace"
        subtitle="Pending specimen queue"
        badge={<StatusBadge variant="scrub-medtech">MedTech</StatusBadge>}
        actions={<button type="button">Order Lab</button>}
      />
    );

    expect(screen.getByRole("heading", { name: "Lab Workspace" })).toBeInTheDocument();
    expect(screen.getByText("Pending specimen queue")).toBeInTheDocument();
    expect(screen.getByText("MedTech")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Order Lab" })).toBeInTheDocument();
  });

  it("renders BentoPanel with soft bento radius, print class, and optional divided mode", () => {
    const { container } = render(
      <BentoPanel title="Active Orders" subtitle="Today" divided>
        <div>Order A</div>
        <div>Order B</div>
      </BentoPanel>
    );

    const section = container.querySelector("section");
    expect(section).toHaveClass("bento-panel", "rounded-2xl", "h-fit");
    expect(screen.getByText("Active Orders")).toBeInTheDocument();
    expect(container.querySelector(".divide-y")).toBeInTheDocument();
  });

  it("renders KpiStrip with clinical tabular monospace values and responsive dividers", () => {
    const { container, rerender } = render(
      <KpiStrip
        columns={2}
        items={[
          { label: "Pending Labs", value: 14, meta: "3 STAT" },
          { label: "Unpaid e-SOA", value: "₱12,400.00" },
        ]}
      />
    );

    expect(container.firstChild).toHaveClass("stat-card", "sm:divide-x");
    expect(screen.getByText("Pending Labs")).toBeInTheDocument();
    expect(screen.getByText("14")).toHaveClass("font-clinical");
    expect(screen.getByText("₱12,400.00")).toHaveClass("font-clinical");

    rerender(
      <KpiStrip
        columns={4}
        items={[
          { label: "A", value: 1 },
          { label: "B", value: 2 },
          { label: "C", value: 3 },
          { label: "D", value: 4 },
        ]}
      />
    );
    expect(container.firstChild).toHaveClass("lg:divide-x");
    expect(container.firstChild).not.toHaveClass("sm:divide-x");
  });

  it("supports keyboard arrow navigation, fallback roving tabIndex, and disabled link guards on WorkspaceTabs", () => {
    const onTabChange = vi.fn();
    const { rerender } = render(
      <WorkspaceTabs
        activeTab="overview"
        onTabChange={onTabChange}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "labs", label: "Labs", count: 4 },
          { id: "rx", label: "Prescriptions", disabled: true },
        ]}
      />
    );

    const overviewTab = screen.getByRole("tab", { name: "Overview" });
    expect(overviewTab).toHaveAttribute("aria-selected", "true");
    expect(overviewTab).toHaveAttribute("tabindex", "0");

    fireEvent.keyDown(overviewTab, { key: "ArrowRight" });
    expect(onTabChange).toHaveBeenCalledWith("labs");

    rerender(
      <WorkspaceTabs
        activeTab="missing-id"
        onTabChange={onTabChange}
        tabs={[
          { id: "rx", label: "Prescriptions", href: "/rx", disabled: true },
          { id: "labs", label: "Labs", href: "/labs" },
        ]}
      />
    );

    expect(screen.getByRole("tab", { name: "Labs" })).toHaveAttribute("tabindex", "0");
    const disabledLink = screen.getByRole("tab", { name: "Prescriptions" });
    expect(disabledLink).toHaveAttribute("tabindex", "-1");
    const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
    disabledLink.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(true);
  });

  it("renders DataTableShell empty state, print classes, and clamped pagination summary", () => {
    const onNextPage = vi.fn();
    const { container, rerender } = render(
      <DataTableShell
        isEmpty
        emptyState={
          <EmptyState
            title="No pending labs"
            description="Orders placed by doctors appear here."
            action={<button type="button">Refresh</button>}
          />
        }
        pagination={{
          page: 1,
          pageSize: 10,
          totalItems: 25,
          onPrevPage: vi.fn(),
          onNextPage,
        }}
      >
        <table>
          <tbody />
        </table>
      </DataTableShell>
    );

    expect(container.firstChild).toHaveClass("data-table");
    expect(screen.getByText("No pending labs")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    expect(screen.getByText("Showing 1-10 of 25 · Page 1 of 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onNextPage).toHaveBeenCalledTimes(1);

    rerender(
      <DataTableShell
        pagination={{
          page: 5,
          pageSize: 10,
          totalItems: 10,
        }}
      >
        <table>
          <tbody />
        </table>
      </DataTableShell>
    );
    expect(screen.getByText("Showing 1-10 of 10 · Page 1 of 1")).toBeInTheDocument();
  });

  it("renders UserCell with Hospital Scrub ring accent and initials fallback", () => {
    const { container } = render(
      <UserCell name="Dr. Elena Santos" meta="MD-10492" scrubTone="doctor" />
    );

    expect(screen.getByText("Dr. Elena Santos")).toBeInTheDocument();
    expect(screen.getByText("MD-10492")).toHaveClass("font-clinical");
    expect(screen.getByText("ES")).toBeInTheDocument();
    expect(container.querySelector(".ring-scrub-doctor")).toBeInTheDocument();
  });

  it("renders KeyValueGrid with mono values and StatusBadge variants", () => {
    render(
      <>
        <KeyValueGrid
          columns={2}
          items={[
            { label: "SOA No.", value: "SOA-2026-0042", mono: true },
            { label: "Discount", value: <StatusBadge variant="info" dot>Senior Citizen</StatusBadge> },
          ]}
        />
        <StatusBadge variant="danger">STAT</StatusBadge>
        <StatusBadge variant="scrub-patient">Patient</StatusBadge>
      </>
    );

    expect(screen.getByText("SOA-2026-0042")).toHaveClass("font-clinical");
    expect(screen.getByText("Senior Citizen").parentElement).toHaveClass("whitespace-nowrap");
    expect(screen.getByText("STAT")).toBeInTheDocument();
    expect(screen.getByText("Patient")).toBeInTheDocument();
  });
});
