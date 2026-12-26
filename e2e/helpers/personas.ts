import path from "node:path";

export type E2ERole =
  | "admin"
  | "doctor"
  | "nurse"
  | "patient"
  | "lab_technician"
  | "cashier";

export type E2EPersona = {
  role: E2ERole;
  email: string;
  firstName: string;
  lastName: string;
  department?: string;
  specialization?: string;
  phone: string;
};

export const E2E_MARKER = "[E2E]";

export const E2E_PERSONAS: readonly E2EPersona[] = [
  {
    role: "admin",
    email: "e2e.admin+clerk_test@example.com",
    firstName: "E2E",
    lastName: "Admin",
    department: "Administration",
    phone: "+639171000001",
  },
  {
    role: "doctor",
    email: "e2e.doctor+clerk_test@example.com",
    firstName: "E2E",
    lastName: "Cardiologist",
    department: "Cardiology",
    specialization: "Cardiology",
    phone: "+639171000002",
  },
  {
    role: "nurse",
    email: "e2e.nurse+clerk_test@example.com",
    firstName: "E2E",
    lastName: "Nurse",
    department: "General Medicine",
    phone: "+639171000003",
  },
  {
    role: "patient",
    email: "e2e.patient+clerk_test@example.com",
    firstName: "E2E",
    lastName: "Patient",
    phone: "+639171000004",
  },
  {
    role: "lab_technician",
    email: "e2e.lab+clerk_test@example.com",
    firstName: "E2E",
    lastName: "LabTech",
    department: "Laboratory",
    phone: "+639171000005",
  },
  {
    role: "cashier",
    email: "e2e.cashier+clerk_test@example.com",
    firstName: "E2E",
    lastName: "Cashier",
    department: "Billing",
    phone: "+639171000006",
  },
] as const;

export function getE2EPassword(): string {
  return process.env.E2E_TEST_PASSWORD?.trim() || "HygieiaE2E!2026#Safe";
}

export function getAuthStatePath(role: E2ERole): string {
  return path.resolve(process.cwd(), "playwright", ".auth", `${role}.json`);
}

export function assertSafeE2EEnvironment(): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to run E2E harness when NODE_ENV is 'production'."
    );
  }
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
  const secretKey = process.env.CLERK_SECRET_KEY || "";

  if (!publishableKey.startsWith("pk_test_")) {
    throw new Error(
      "Refusing to run E2E harness: NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY must be a development key (pk_test_*)."
    );
  }
  if (!secretKey.startsWith("sk_test_")) {
    throw new Error(
      "Refusing to run E2E harness: CLERK_SECRET_KEY must be a development key (sk_test_*)."
    );
  }
}
