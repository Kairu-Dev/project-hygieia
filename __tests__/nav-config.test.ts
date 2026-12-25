import { describe, expect, it } from "vitest";
import {
  getNavForRole,
  getPrimaryMobileNav,
  isNavItemActive,
} from "@/components/shell/nav-config";

describe("nav-config role visibility and mobile ergonomics", () => {
  it("returns Admin-scoped links and excludes patient/doctor-only links", () => {
    const groups = getNavForRole("admin");
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(names).toContain("Dashboard");
    expect(names).toContain("Users");
    expect(names).toContain("Doctors");
    expect(names).toContain("Staffs");
    expect(names).toContain("Patients");
    expect(names).toContain("Appointments");
    expect(names).toContain("Medical Records");
    expect(names).toContain("Billing Overview");
    expect(names).toContain("Settings");
    expect(names).not.toContain("Profile");
    expect(names).not.toContain("Referrals");
  });

  it("returns Doctor-scoped links including Referrals and excluding Users/Doctors", () => {
    const groups = getNavForRole("doctor");
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(names).toContain("Referrals");
    expect(names).toContain("Settings");
    expect(names).not.toContain("Users");
    expect(names).not.toContain("Doctors");
  });

  it("returns Nurse-scoped links excluding billing, referrals, and settings", () => {
    const groups = getNavForRole("nurse");
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(names).toEqual([
      "Dashboard",
      "Patients",
      "Appointments",
      "Medical Records",
    ]);
  });

  it("returns Patient-scoped links excluding clinical management routes", () => {
    const groups = getNavForRole("patient");
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(names).toEqual([
      "Dashboard",
      "Profile",
      "Appointments",
      "Records",
      "Billing",
    ]);
  });

  it("caps primary mobile bottom navigation at 4 items and places remaining items in overflow", () => {
    const { primary, overflow } = getPrimaryMobileNav("admin");
    expect(primary.length).toBeLessThanOrEqual(4);
    expect(overflow.length).toBeGreaterThan(0);

    const nurseMobile = getPrimaryMobileNav("nurse");
    expect(nurseMobile.primary.length).toBeLessThanOrEqual(4);
  });

  it("matches active route paths accurately", () => {
    expect(isNavItemActive("/record/appointments", "/record/appointments/123")).toBe(true);
    expect(isNavItemActive("/", "/admin", "admin")).toBe(true);
    expect(isNavItemActive("/record/patients", "/record/appointments")).toBe(false);
  });
});
