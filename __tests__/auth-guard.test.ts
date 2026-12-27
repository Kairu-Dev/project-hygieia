import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

import {
  AuthorizationError,
  isAuthorizationError,
  requireAuth,
  requirePatientOwnershipOrRoles,
  requireRole,
} from "@/lib/auth-guard";
import { checkRole } from "@/utils/roles";
import { logServerError } from "@/lib/logger";

describe("lib/auth-guard", () => {
  beforeEach(() => {
    mockAuth.mockReset();
  });

  it("throws 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue({ userId: null, sessionClaims: null });

    await expect(requireAuth()).rejects.toMatchObject({
      name: "AuthorizationError",
      status: 401,
    });
  });

  it("defaults authenticated user with missing role metadata to patient", async () => {
    mockAuth.mockResolvedValue({ userId: "user_1", sessionClaims: {} });

    const ctx = await requireAuth();
    expect(ctx).toEqual({ userId: "user_1", role: "patient" });
  });

  it("normalizes uppercase role claims to lowercase", async () => {
    mockAuth.mockResolvedValue({
      userId: "user_admin",
      sessionClaims: { metadata: { role: "ADMIN" } },
    });

    const ctx = await requireRole(["admin"]);
    expect(ctx).toEqual({ userId: "user_admin", role: "admin" });
  });

  it("normalizes mixed-case role metadata in checkRole", async () => {
    mockAuth.mockResolvedValue({
      userId: "user_medtech",
      sessionClaims: { metadata: { role: "Lab_Technician" } },
    });

    await expect(checkRole("LAB_TECHNICIAN")).resolves.toBe(true);
    await expect(checkRole("CASHIER")).resolves.toBe(false);
  });

  it("throws 403 when role is not allowed", async () => {
    mockAuth.mockResolvedValue({
      userId: "user_patient",
      sessionClaims: { metadata: { role: "patient" } },
    });

    await expect(requireRole(["admin", "doctor"])).rejects.toMatchObject({
      status: 403,
    });
  });

  it("permits patient owner or authorized staff role", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });
    await expect(
      requirePatientOwnershipOrRoles("pat_1", ["admin", "doctor"])
    ).resolves.toEqual({ userId: "pat_1", role: "patient" });

    mockAuth.mockResolvedValue({
      userId: "doc_1",
      sessionClaims: { metadata: { role: "doctor" } },
    });
    await expect(
      requirePatientOwnershipOrRoles("pat_1", ["admin", "doctor"])
    ).resolves.toEqual({ userId: "doc_1", role: "doctor" });
  });

  it("rejects cross-patient access (IDOR)", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_2",
      sessionClaims: { metadata: { role: "patient" } },
    });

    try {
      await requirePatientOwnershipOrRoles("pat_1", ["admin", "doctor"]);
      expect.fail("Expected AuthorizationError");
    } catch (err) {
      expect(isAuthorizationError(err)).toBe(true);
      expect((err as AuthorizationError).status).toBe(403);
    }
  });
});

describe("lib/logger", () => {
  it("logs sanitized JSON with correlationId and omits raw error message/stack", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const secret = "PHI_PATIENT_NAME_DOE_JANE";
    const result = logServerError("test.scope", new TypeError(secret), {
      action: "fetch",
    });

    expect(result.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(spy).toHaveBeenCalledTimes(1);
    const logged = spy.mock.calls[0][0] as string;
    expect(logged).toContain(result.correlationId);
    expect(logged).toContain("TypeError");
    expect(logged).toContain("test.scope");
    expect(logged).not.toContain(secret);
    spy.mockRestore();
  });
});
