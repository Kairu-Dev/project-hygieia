import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkRoleMock } = vi.hoisted(() => ({
  checkRoleMock: vi.fn(),
}));

vi.mock("@/utils/roles", () => ({
  checkRole: checkRoleMock,
}));

vi.mock("@/components/settings/services-settings", () => ({
  ServiceSettings: () => <div data-testid="services-settings">Services Panel</div>,
}));

vi.mock("@/components/keyword-management", () => ({
  KeywordManagement: () => <div data-testid="keyword-management">Keywords Panel</div>,
}));

import SystemSettingPage from "@/app/(protected)/system-settings/page";

describe("SystemSettingPage RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows Access Denied when user is neither ADMIN nor DOCTOR", async () => {
    checkRoleMock.mockResolvedValue(false);
    const ui = await SystemSettingPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByTestId("services-settings")).not.toBeInTheDocument();
    expect(screen.queryByTestId("keyword-management")).not.toBeInTheDocument();
  });

  it("restricts DOCTOR to Keywords tab only", async () => {
    checkRoleMock.mockImplementation(async (role: string) => role === "DOCTOR");
    const ui = await SystemSettingPage({
      searchParams: Promise.resolve({ cat: "services" }),
    });
    render(ui);

    expect(screen.getByText("System Settings")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Services/i })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Keywords/i })).toBeInTheDocument();
    expect(screen.getByTestId("keyword-management")).toBeInTheDocument();
    expect(screen.queryByTestId("services-settings")).not.toBeInTheDocument();
  });

  it("grants ADMIN access to both Services and Keywords tabs", async () => {
    checkRoleMock.mockImplementation(async (role: string) => role === "ADMIN");
    const ui = await SystemSettingPage({
      searchParams: Promise.resolve({ cat: "services" }),
    });
    render(ui);

    expect(screen.getByRole("tab", { name: /Services/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Keywords/i })).toBeInTheDocument();
    expect(screen.getByTestId("services-settings")).toBeInTheDocument();
  });
});
