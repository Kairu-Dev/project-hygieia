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

describe("proxy.ts RBAC enforcement", () => {
  beforeEach(() => {
    mockAuthState = { userId: null };
  });

  it("redirects unauthenticated visitors from protected routes to /sign-in", async () => {
    const req = new NextRequest("http://localhost:3000/admin");
    const res = await (proxy as unknown as (r: NextRequest) => Promise<Response>)(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in");
  });

  it("allows an admin to access /admin", async () => {
    mockAuthState = {
      userId: "user_admin",
      sessionClaims: { metadata: { role: "admin" } },
    };
    const req = new NextRequest("http://localhost:3000/admin");
    const res = await (proxy as unknown as (r: NextRequest) => Promise<Response>)(req);
    expect(res.headers.get("location")).toBeNull();
  });

  it("redirects a patient requesting /admin back to /patient", async () => {
    mockAuthState = {
      userId: "user_patient",
      sessionClaims: { metadata: { role: "patient" } },
    };
    const req = new NextRequest("http://localhost:3000/admin");
    const res = await (proxy as unknown as (r: NextRequest) => Promise<Response>)(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/patient");
  });

  it("defaults authenticated users without role metadata to patient", async () => {
    mockAuthState = { userId: "user_norole" };
    const req = new NextRequest("http://localhost:3000/doctor");
    const res = await (proxy as unknown as (r: NextRequest) => Promise<Response>)(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/patient");
  });
});
