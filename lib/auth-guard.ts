import { auth } from "@clerk/nextjs/server";

export type AppRole =
  | "admin"
  | "doctor"
  | "nurse"
  | "lab_technician"
  | "cashier"
  | "physical_therapist"
  | "patient";

export interface AuthContext {
  userId: string;
  role: AppRole;
}

export class AuthorizationError extends Error {
  readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export async function requireAuth(): Promise<AuthContext> {
  const { userId, sessionClaims } = await auth();

  if (!userId) {
    throw new AuthorizationError(401, "Unauthorized");
  }

  const rawRole = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  const role = (rawRole ? rawRole.toLowerCase() : "patient") as AppRole;

  return { userId, role };
}

export async function requireRole(allowedRoles: readonly AppRole[]): Promise<AuthContext> {
  const ctx = await requireAuth();
  const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase());

  if (!normalizedAllowed.includes(ctx.role)) {
    throw new AuthorizationError(403, "Forbidden");
  }

  return ctx;
}

export async function requirePatientOwnershipOrRoles(
  patientId: string,
  staffRoles: readonly AppRole[]
): Promise<AuthContext> {
  const ctx = await requireAuth();
  const normalizedStaff = staffRoles.map((r) => r.toLowerCase());

  if (ctx.userId === patientId || normalizedStaff.includes(ctx.role)) {
    return ctx;
  }

  throw new AuthorizationError(403, "Forbidden");
}

export function isAuthorizationError(error: unknown): error is AuthorizationError {
  return error instanceof AuthorizationError;
}
