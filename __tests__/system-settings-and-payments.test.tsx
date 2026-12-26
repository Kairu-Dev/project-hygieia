import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const mockCheckRole = vi.fn();

vi.mock("@/utils/roles", () => ({
  checkRole: (...args: unknown[]) => mockCheckRole(...args),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("payment_id=123"),
}));

vi.mock("@/components/settings/services-settings", () => ({
  ServiceSettings: () => <div data-testid="services-settings" />,
}));

vi.mock("@/components/keyword-management", () => ({
  KeywordManagement: () => <div data-testid="keyword-management" />,
}));

import SystemSettingPage from "@/app/(protected)/system-settings/page";
import PaymentSuccessPage from "@/app/(protected)/payment/success/page";
import PaymentFailedPage from "@/app/(protected)/payment/failed/page";

describe("System settings role-gating and payment outcomes", () => {
  beforeEach(() => {
    mockCheckRole.mockReset();
  });

  it("denies access to unauthorized roles (Patient/Nurse)", async () => {
    mockCheckRole.mockResolvedValue(false);
    render(await SystemSettingPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByTestId("services-settings")).not.toBeInTheDocument();
    expect(screen.queryByTestId("keyword-management")).not.toBeInTheDocument();
  });

  it("allows Doctor to access keywords only", async () => {
    mockCheckRole.mockImplementation(async (role: string) => role === "DOCTOR");
    render(await SystemSettingPage({ searchParams: Promise.resolve({ cat: "services" }) }));
    expect(screen.getByTestId("keyword-management")).toBeInTheDocument();
    expect(screen.queryByTestId("services-settings")).not.toBeInTheDocument();
  });

  it("allows Admin to access services settings", async () => {
    mockCheckRole.mockImplementation(async (role: string) => role === "ADMIN");
    render(await SystemSettingPage({ searchParams: Promise.resolve({ cat: "services" }) }));
    expect(screen.getByTestId("services-settings")).toBeInTheDocument();
  });

  it("renders PaymentSuccessPage and PaymentFailedPage with back link", async () => {
    render(<PaymentSuccessPage />);
    expect(await screen.findByText("Payment Successful")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to dashboard/i })).toHaveAttribute("href", "/");

    render(<PaymentFailedPage />);
    expect(await screen.findByText("Payment Failed")).toBeInTheDocument();
  });
});
