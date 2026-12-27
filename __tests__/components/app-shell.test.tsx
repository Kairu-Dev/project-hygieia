import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockPathname = "/patient/registration";
const signOutMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    onClick,
    "aria-current": ariaCurrent,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
    "aria-current"?: "page";
  }) => (
    <a
      href={href}
      className={className}
      onClick={onClick}
      aria-current={ariaCurrent}
    >
      {children}
    </a>
  ),
}));

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => ({ userId: "user_123" }),
  useClerk: () => ({ signOut: signOutMock }),
  UserButton: () => <div data-testid="clerk-user-button">UserMenu</div>,
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

import { AppShell } from "@/components/shell/app-shell";

describe("AppShell onboarding isolation and unclipped desktop rail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("renders distraction-free onboarding shell on /patient/registration without sidebar or mobile nav", () => {
    mockPathname = "/patient/registration";
    render(
      <AppShell role="patient">
        <div>Patient Onboarding Form</div>
      </AppShell>
    );

    expect(screen.getByText("Patient Onboarding Form")).toBeInTheDocument();
    expect(screen.getByText("Project Hygieia")).toBeInTheDocument();
    expect(
      screen.getByText(/Step 1 of 1 · Patient Onboarding/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Toggle theme" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Logout/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("complementary", { name: /Primary navigation/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: /Mobile navigation/i })
    ).not.toBeInTheDocument();
  });

  it("renders unclipped desktop rail with native overflow-x-hidden container on standard routes", () => {
    mockPathname = "/admin";
    render(
      <AppShell role="admin">
        <div>Admin Dashboard</div>
      </AppShell>
    );

    const sidebar = screen.getByRole("complementary", {
      name: /Primary navigation/i,
    });
    expect(sidebar).toBeInTheDocument();
    expect(sidebar.innerHTML).toContain("overflow-x-hidden");
    expect(screen.getAllByText("TRIAGE").length).toBeGreaterThan(0);
    expect(screen.getAllByText("AEGIS").length).toBeGreaterThan(0);
  });
});
