import { describe, expect, it } from "vitest";
import {
  getNavForRole,
  getPrimaryMobileNav,
  isNavItemActive,
  resolveBreadcrumb,
  type SubordinateModule,
} from "@/components/shell/nav-config";

describe("nav-config HYGIEIA subordinate modules, role visibility, and breadcrumbs", () => {
  it("groups Admin-scoped links under TRIAGE, ASCLEPIUS, THEIA, ATHENA, and AEGIS", () => {
    const groups = getNavForRole("admin");
    const moduleIds = groups.map((g) => g.module);
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(moduleIds).toEqual<SubordinateModule[]>([
      "TRIAGE",
      "ASCLEPIUS",
      "THEIA",
      "ATHENA",
      "AEGIS",
    ]);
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

  it("groups Doctor-scoped links under TRIAGE, ASCLEPIUS, HERMES, ATHENA, and AEGIS aligned with lib/routes.ts", () => {
    const groups = getNavForRole("doctor");
    const moduleIds = groups.map((g) => g.module);
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(moduleIds).toEqual<SubordinateModule[]>([
      "TRIAGE",
      "ASCLEPIUS",
      "HERMES",
      "ATHENA",
      "AEGIS",
    ]);
    expect(names).toContain("Referrals");
    expect(names).toContain("Symptom Keywords");
    expect(names).toContain("Staffs");
    expect(names).not.toContain("Billing Overview");
    expect(names).not.toContain("Settings");
    expect(names).not.toContain("Users");
    expect(names).not.toContain("Doctors");
  });

  it("includes Prisma enum roles lab_technician and cashier with dedicated workspaces", () => {
    const labNames = getNavForRole("lab_technician").flatMap((g) =>
      g.items.map((i) => i.name)
    );
    const cashierNames = getNavForRole("cashier").flatMap((g) =>
      g.items.map((i) => i.name)
    );

    expect(labNames).toEqual(["Lab Workspace", "Appointments", "Medical Records"]);
    expect(cashierNames).toEqual(["Cashier Desk", "Appointments", "Billing Overview"]);
  });

  it("groups Nurse-scoped links strictly under TRIAGE and ASCLEPIUS", () => {
    const groups = getNavForRole("nurse");
    const moduleIds = groups.map((g) => g.module);
    const names = groups.flatMap((g) => g.items.map((i) => i.name));

    expect(moduleIds).toEqual<SubordinateModule[]>(["TRIAGE", "ASCLEPIUS"]);
    expect(names).toEqual([
      "Dashboard",
      "Appointments",
      "Patients",
      "Medical Records",
    ]);
  });

  it("returns zero staff subordinate module groups for patient role", () => {
    expect(getNavForRole("patient")).toEqual([]);
  });

  it("resolves plain-English breadcrumbs with zero Greek codenames for patients", () => {
    expect(resolveBreadcrumb("/record/appointments", "patient")).toEqual({
      module: null,
      title: "Appointments",
      trail: ["Appointments"],
    });
    expect(resolveBreadcrumb("/record/billing/patient", "patient")).toEqual({
      module: null,
      title: "Billing",
      trail: ["Billing"],
    });
  });

  it("caps primary mobile bottom navigation at 4 items and groups overflow by subordinate module", () => {
    const { primary, overflow, overflowGroups } = getPrimaryMobileNav("admin");
    expect(primary.length).toBeLessThanOrEqual(4);
    expect(overflow.length).toBeGreaterThan(0);
    expect(overflowGroups.length).toBeGreaterThan(0);
    expect(overflowGroups.flatMap((g) => g.items)).toHaveLength(overflow.length);

    const nurseMobile = getPrimaryMobileNav("nurse");
    expect(nurseMobile.primary.length).toBeLessThanOrEqual(4);
  });

  it("matches active route paths accurately", () => {
    expect(isNavItemActive("/record/appointments", "/record/appointments/123")).toBe(true);
    expect(isNavItemActive("/", "/admin", "admin")).toBe(true);
    expect(isNavItemActive("/record/patients", "/record/appointments")).toBe(false);
  });

  it("resolves HYGIEIA / <MODULE> / <View> breadcrumbs for static and dynamic routes", () => {
    expect(resolveBreadcrumb("/doctor/referral-management", "doctor")).toEqual({
      module: "HERMES",
      title: "Referrals",
      trail: ["HYGIEIA", "HERMES", "Referrals"],
    });

    expect(resolveBreadcrumb("/patient/pat_123", "doctor")).toEqual({
      module: "ASCLEPIUS",
      title: "Patient Overview",
      trail: ["HYGIEIA", "ASCLEPIUS", "Patient Overview"],
    });

    expect(resolveBreadcrumb("/record/appointments/42", "nurse")).toEqual({
      module: "TRIAGE",
      title: "Appointment Detail",
      trail: ["HYGIEIA", "TRIAGE", "Appointment Detail"],
    });

    expect(resolveBreadcrumb("/doctor", "doctor")).toEqual({
      module: "TRIAGE",
      title: "Dashboard",
      trail: ["HYGIEIA", "TRIAGE", "Dashboard"],
    });
  });
});
