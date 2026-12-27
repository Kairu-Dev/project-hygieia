import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockPathname = "/record/appointments";
const signOutMock = vi.fn();
const pushMock = vi.fn();
const setThemeMock = vi.fn();
let mockThemeState = { theme: "light", resolvedTheme: "light" };

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: pushMock }),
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
  useTheme: () => ({ ...mockThemeState, setTheme: setThemeMock }),
}));

import { AppShell } from "@/components/shell/app-shell";

describe("AppShell adaptive layout, dark clinical rail, and module breadcrumbs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/record/appointments";
    mockThemeState = { theme: "light", resolvedTheme: "light" };
    window.localStorage.clear();
  });

  it("renders dark charcoal rail, subordinate module headings, role-scoped links, and HYGIEIA breadcrumb", () => {
    mockPathname = "/doctor/referral-management";
    render(
      <AppShell role="doctor">
        <div>Clinical Workspace</div>
      </AppShell>
    );

    const sidebar = screen.getByRole("complementary", { name: /Primary navigation/i });
    expect(sidebar.className).toContain("bg-rail-background");
    expect(screen.getAllByText("Hygieia").length).toBeGreaterThan(0);
    expect(screen.getByText("Clinical Workspace")).toBeInTheDocument();
    expect(screen.getAllByText("TRIAGE").length).toBeGreaterThan(0);
    expect(screen.getAllByText("HERMES").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Referrals").length).toBeGreaterThan(0);
    expect(screen.queryByText("Users")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Toggle theme" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Referrals");
    expect(screen.getByText("HYGIEIA / HERMES / Referrals")).toBeInTheDocument();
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

  it("renders mobile bottom navigation with 44px touch targets and grouped subordinate modules in More sheet", () => {
    render(
      <AppShell role="admin">
        <div>Mobile Workspace</div>
      </AppShell>
    );

    const mobileNav = screen.getByRole("navigation", { name: /Mobile navigation/i });
    expect(mobileNav).toBeInTheDocument();
    const moreBtn = screen.getByRole("button", { name: /More/i });
    expect(moreBtn.className).toContain("min-h-[44px]");

    fireEvent.click(moreBtn);
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("AEGIS")).toBeInTheDocument();
    expect(within(sheet).getByText("THEIA")).toBeInTheDocument();
  });

  it("renders calm daylight top pill nav with zero dark sidebar or Greek codenames for patients", () => {
    mockPathname = "/patient";
    render(
      <AppShell role="patient">
        <div>Patient Home</div>
      </AppShell>
    );

    expect(
      screen.queryByRole("complementary", { name: /Primary navigation/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /Patient navigation/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText("Home").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Appointments").length).toBeGreaterThan(0);
    expect(screen.getAllByText("My Health").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Billing").length).toBeGreaterThan(0);
    expect(screen.queryByText("TRIAGE")).not.toBeInTheDocument();
    expect(screen.queryByText("ASCLEPIUS")).not.toBeInTheDocument();
    expect(screen.queryByText("THEIA")).not.toBeInTheDocument();
  });

  it("opens staff-only Command Palette with Ctrl+K and ignores Ctrl+K for patients", () => {
    mockPathname = "/doctor";
    const { unmount } = render(
      <AppShell role="doctor">
        <div>Doctor Home</div>
      </AppShell>
    );

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = screen.getByRole("dialog");
    const searchInput = within(dialog).getByLabelText("Search commands");
    expect(searchInput).toBeInTheDocument();
    expect(within(dialog).getByText("Referrals")).toBeInTheDocument();
    expect(within(dialog).queryByText("Users")).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Referrals" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });
    expect(pushMock).toHaveBeenCalledWith("/doctor/referral-management");

    unmount();

    mockThemeState = { theme: "system", resolvedTheme: "dark" };
    mockPathname = "/doctor";
    const { unmount: unmountDark } = render(
      <AppShell role="doctor">
        <div>Doctor Home</div>
      </AppShell>
    );
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const darkDialog = screen.getByRole("dialog");
    expect(within(darkDialog).getByText("Switch to Light Mode")).toBeInTheDocument();
    fireEvent.click(within(darkDialog).getByText("Switch to Light Mode"));
    expect(setThemeMock).toHaveBeenCalledWith("light");
    unmountDark();

    mockPathname = "/patient";
    render(
      <AppShell role="patient">
        <div>Patient Home</div>
      </AppShell>
    );
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("resets CommandPalette query on Ctrl+K toggle-close and keeps options non-tabbable", () => {
    mockPathname = "/doctor";
    render(
      <AppShell role="doctor">
        <div>Doctor Home</div>
      </AppShell>
    );

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const searchInput = within(screen.getByRole("dialog")).getByLabelText("Search commands");
    const firstOption = within(screen.getByRole("dialog")).getAllByRole("option")[0];
    expect(firstOption).toHaveAttribute("tabindex", "-1");

    fireEvent.change(searchInput, { target: { value: "Referrals" } });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(within(screen.getByRole("dialog")).getByLabelText("Search commands")).toHaveValue("");
  });

  it("fails closed to patient shell for unknown or empty roles", () => {
    mockPathname = "/patient";
    render(
      <AppShell role="unknown_role">
        <div>Fallback Content</div>
      </AppShell>
    );

    expect(
      screen.queryByRole("complementary", { name: /Primary navigation/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /Patient navigation/i })
    ).toBeInTheDocument();
  });
});
