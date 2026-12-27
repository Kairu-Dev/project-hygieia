import { describe, expect, it } from "vitest";
import { getRoleHomePath, routeAccess } from "@/lib/routes";

function matchRouteRoles(pathname: string): string[] | undefined {
  for (const [pattern, roles] of Object.entries(routeAccess)) {
    const regex = new RegExp(`^${pattern}$`);
    if (regex.test(pathname)) {
      return roles;
    }
  }
  return undefined;
}

describe("routeAccess", () => {
  it("restricts /admin routes to admin role only", () => {
    expect(matchRouteRoles("/admin")).toEqual(["admin"]);
    expect(matchRouteRoles("/admin/settings")).toEqual(["admin"]);
  });

  it("allows patient, admin, doctor, and nurse on /patient routes", () => {
    expect(matchRouteRoles("/patient")).toEqual([
      "patient",
      "admin",
      "doctor",
      "nurse",
    ]);
    expect(matchRouteRoles("/patient/appointments")).toEqual([
      "patient",
      "admin",
      "doctor",
      "nurse",
    ]);
  });

  it("restricts /doctor routes to doctor role only", () => {
    expect(matchRouteRoles("/doctor")).toEqual(["doctor"]);
    expect(matchRouteRoles("/doctor/appointments")).toEqual(["doctor"]);
  });

  it("restricts /lab_technician to lab_technician and admin", () => {
    expect(matchRouteRoles("/lab_technician")).toEqual([
      "lab_technician",
      "admin",
    ]);
    expect(matchRouteRoles("/lab_technician/orders")).toEqual([
      "lab_technician",
      "admin",
    ]);
  });

  it("restricts /cashier to cashier and admin", () => {
    expect(matchRouteRoles("/cashier")).toEqual(["cashier", "admin"]);
    expect(matchRouteRoles("/cashier/terminal")).toEqual(["cashier", "admin"]);
  });

  it("restricts /staff routes to nurse, lab_technician, and cashier", () => {
    expect(matchRouteRoles("/staff")).toEqual([
      "nurse",
      "lab_technician",
      "cashier",
    ]);
    expect(matchRouteRoles("/staff/patients")).toEqual([
      "nurse",
      "lab_technician",
      "cashier",
    ]);
  });

  it("defines role mappings for /record management routes", () => {
    expect(matchRouteRoles("/record/users")).toEqual(["admin"]);
    expect(matchRouteRoles("/record/doctors")).toEqual(["admin"]);
    expect(matchRouteRoles("/record/doctors/doc-1")).toEqual([
      "admin",
      "doctor",
    ]);
    expect(matchRouteRoles("/record/staffs")).toEqual(["admin", "doctor"]);
    expect(matchRouteRoles("/record/patients")).toEqual([
      "admin",
      "doctor",
      "nurse",
    ]);
  });

  it("defines /patient/registration(.*) rule before /patient(.*) in routeAccess", () => {
    const keys = Object.keys(routeAccess);
    expect(keys.indexOf("/patient/registration(.*)")).toBeLessThan(
      keys.indexOf("/patient(.*)")
    );
    expect(matchRouteRoles("/patient/registration")).toEqual(["patient"]);
  });

  it("orders /record/billing/patient(.*) before /record/billing(.*)", () => {
    const keys = Object.keys(routeAccess);
    expect(keys.indexOf("/record/billing/patient(.*)")).toBeLessThan(
      keys.indexOf("/record/billing(.*)")
    );
    expect(matchRouteRoles("/record/billing/patient")).toEqual([
      "patient",
      "admin",
      "cashier",
    ]);
    expect(matchRouteRoles("/record/billing")).toEqual(["admin", "cashier"]);
  });
});

describe("getRoleHomePath", () => {
  it("maps every recognized role to a valid permitted home path", () => {
    expect(getRoleHomePath("admin")).toBe("/admin");
    expect(getRoleHomePath("doctor")).toBe("/doctor");
    expect(getRoleHomePath("nurse")).toBe("/nurse");
    expect(getRoleHomePath("patient")).toBe("/patient");
    expect(getRoleHomePath("lab_technician")).toBe("/lab_technician");
    expect(getRoleHomePath("cashier")).toBe("/cashier");
  });

  it("handles case-insensitivity and safe fallbacks", () => {
    expect(getRoleHomePath("LAB_TECHNICIAN")).toBe("/lab_technician");
    expect(getRoleHomePath("Cashier")).toBe("/cashier");
    expect(getRoleHomePath("sign-in")).toBe("/sign-in");
    expect(getRoleHomePath(null)).toBe("/sign-in");
    expect(getRoleHomePath(undefined)).toBe("/sign-in");
    expect(getRoleHomePath("")).toBe("/sign-in");
    expect(getRoleHomePath("unknown_role")).toBe("/patient");
  });
});
