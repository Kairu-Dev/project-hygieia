import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockAuthState: {
  userId: string | null;
  sessionClaims?: { metadata?: { role?: string } };
} = { userId: null };

vi.mock("@clerk/nextjs/server", () => ({
  createRouteMatcher: (patterns: string[]) => {
    const regexes = patterns.map((p) => new RegExp(`^${p}$`));
    return (req: NextRequest) => {
      const pathname = new URL(req.url).pathname;
      return regexes.some((r) => r.test(pathname));
    };
  },
  clerkMiddleware:
    (handler: (auth: () => Promise<typeof mockAuthState>, req: NextRequest) => unknown) =>
    (req: NextRequest) =>
      handler(async () => mockAuthState, req),
}));

import proxy from "@/proxy";

async function request(pathname: string, role?: string) {
  mockAuthState = role
    ? { userId: `user_${role}`, sessionClaims: { metadata: { role } } }
    : { userId: null };
  const req = new NextRequest(`http://localhost:3000${pathname}`);
  const res = await (proxy as unknown as (r: NextRequest) => Promise<Response>)(req);
  return res.headers.get("location");
}

describe("proxy route protection matrix", () => {
  beforeEach(() => {
    mockAuthState = { userId: null };
  });

  it.each([
    "/admin",
    "/doctor",
    "/nurse",
    "/lab_technician",
    "/cashier",
    "/staff",
    "/system-settings",
    "/patient/registration",
    "/record/appointments",
    "/record/appointments/42",
    "/record/billing",
    "/record/billing/patient",
    "/record/medical-records",
    "/record/payments",
    "/payment",
  ])("redirects unauthenticated visitors from %s to /sign-in", async (path) => {
    expect(await request(path)).toBe("http://localhost:3000/sign-in");
  });

  it.each([
    ["/admin", "admin", null],
    ["/system-settings", "admin", null],
    ["/system-settings", "doctor", null],
    ["/system-settings", "nurse", "http://localhost:3000/nurse"],
    ["/system-settings", "patient", "http://localhost:3000/patient"],
    ["/nurse", "nurse", null],
    ["/nurse", "admin", null],
    ["/nurse", "patient", "http://localhost:3000/patient"],
    ["/lab_technician", "lab_technician", null],
    ["/lab_technician", "admin", null],
    ["/lab_technician", "cashier", "http://localhost:3000/cashier"],
    ["/lab_technician", "patient", "http://localhost:3000/patient"],
    ["/cashier", "cashier", null],
    ["/cashier", "admin", null],
    ["/cashier", "nurse", "http://localhost:3000/nurse"],
    ["/cashier", "lab_technician", "http://localhost:3000/lab_technician"],
    ["/cashier", "patient", "http://localhost:3000/patient"],
    ["/patient/registration", "patient", null],
    ["/patient/registration", "doctor", "http://localhost:3000/doctor"],
    ["/record/billing/patient", "patient", null],
    ["/record/billing", "patient", "http://localhost:3000/patient"],
    ["/record/billing", "cashier", null],
    ["/record/billing", "admin", null],
    ["/record/medical-records", "doctor", null],
    ["/record/medical-records", "nurse", null],
    ["/record/medical-records", "lab_technician", null],
    ["/record/medical-records", "patient", "http://localhost:3000/patient"],
    ["/record/payments", "cashier", null],
    ["/record/payments", "patient", null],
    ["/record/payments", "doctor", "http://localhost:3000/doctor"],
    ["/payment", "patient", null],
    ["/payment/123", "cashier", null],
    ["/record/appointments/99", "patient", null],
    ["/record/appointments/99", "doctor", null],
    ["/admin", "lab_technician", "http://localhost:3000/lab_technician"],
    ["/doctor", "lab_technician", "http://localhost:3000/lab_technician"],
    ["/admin", "cashier", "http://localhost:3000/cashier"],
    ["/doctor", "cashier", "http://localhost:3000/cashier"],
  ])("route %s for role %s -> %s", async (path, role, expectedLocation) => {
    expect(await request(path, role)).toBe(expectedLocation);
  });
});
