import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockPathname = "/record/appointments";
const signOutMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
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
    <a href={href} className={className} onClick={onClick} aria-current={ariaCurrent}>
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

describe("AppShell adaptive layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/record/appointments";
    window.localStorage.clear();
  });

  it("renders Hygieia branding, role-scoped links, active route indicator, and ModeToggle", () => {
    render(
      <AppShell role="doctor">
        <div>Clinical Workspace</div>
      </AppShell>
    );

    expect(screen.getAllByText("Hygieia").length).toBeGreaterThan(0);
    expect(screen.getByText("Clinical Workspace")).toBeInTheDocument();
    expect(screen.getAllByText("Referrals").length).toBeGreaterThan(0);
    expect(screen.queryByText("Users")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Toggle theme" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/appointments/i);
  });

  it("toggles desktop sidebar collapse via button and Ctrl+B shortcut", () => {
    render(
      <AppShell role="admin">
        <div>Admin Workspace</div>
      </AppShell>
    );

    const toggleBtn = screen.getByRole("button", { name: /Collapse sidebar/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByRole("button", { name: /Expand sidebar/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Patients" }).length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(screen.getByRole("button", { name: /Collapse sidebar/i })).toBeInTheDocument();
  });

  it("renders mobile bottom navigation with 44px touch targets and More sheet trigger", () => {
    render(
      <AppShell role="admin">
        <div>Mobile Workspace</div>
      </AppShell>
    );

    const mobileNav = screen.getByRole("navigation", { name: /Mobile navigation/i });
    expect(mobileNav).toBeInTheDocument();
    const moreBtn = screen.getByRole("button", { name: /More/i });
    expect(moreBtn.className).toContain("min-h-[44px]");
  });
});
