import "../e2e/helpers/load-env";
import path from "node:path";
import { createClerkClient } from "@clerk/nextjs/server";
import { Gender, JOBTYPE, Role, Status } from "@prisma/client";
import db from "../lib/db";
import {
  assertSafeE2EEnvironment,
  E2E_MARKER,
  E2E_PERSONAS,
  getE2EPassword,
  type E2ERole,
} from "../e2e/helpers/personas";

const WORKING_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const STAFF_ROLE_MAP: Record<Exclude<E2ERole, "doctor" | "patient">, Role> = {
  admin: Role.ADMIN,
  nurse: Role.NURSE,
  lab_technician: Role.LAB_TECHNICIAN,
  cashier: Role.CASHIER,
};

export async function cleanupE2ERecords(): Promise<void> {
  assertSafeE2EEnvironment();

  const deletedReferrals = await db.referral.deleteMany({
    where: {
      OR: [
        { reason_for_referral: { contains: E2E_MARKER } },
        { clinical_notes: { contains: E2E_MARKER } },
        { referral_number: { startsWith: "E2E-" } },
      ],
    },
  });

  const deletedMedical = await db.medicalRecords.deleteMany({
    where: {
      OR: [
        { notes: { contains: E2E_MARKER } },
        { treatment_plan: { contains: E2E_MARKER } },
        { appointment: { note: { contains: E2E_MARKER } } },
        { appointment: { reason: { contains: E2E_MARKER } } },
      ],
    },
  });

  const deletedAppointments = await db.appointment.deleteMany({
    where: {
      OR: [
        { note: { contains: E2E_MARKER } },
        { reason: { contains: E2E_MARKER } },
      ],
    },
  });

  console.log(
    `[E2E cleanup] Removed ${deletedReferrals.count} referrals, ${deletedMedical.count} medical records, ${deletedAppointments.count} appointments.`
  );
}

export async function seedE2EPersonas(): Promise<Record<E2ERole, string>> {
  assertSafeE2EEnvironment();

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed E2E personas.");
  }

  const clerk = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY!,
    publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!,
  });

  const password = getE2EPassword();
  const userIds = {} as Record<E2ERole, string>;

  for (const persona of E2E_PERSONAS) {
    const existing = await clerk.users.getUserList({
      emailAddress: [persona.email],
      limit: 1,
    });

    let clerkUserId: string;

    if (existing.data.length > 0) {
      const user = existing.data[0];
      clerkUserId = user.id;
      await clerk.users.updateUser(user.id, {
        firstName: persona.firstName,
        lastName: persona.lastName,
        password,
        skipPasswordChecks: true,
      });
      await clerk.users.updateUserMetadata(user.id, {
        publicMetadata: { role: persona.role },
      });
    } else {
      const created = await clerk.users.createUser({
        emailAddress: [persona.email],
        firstName: persona.firstName,
        lastName: persona.lastName,
        password,
        skipPasswordChecks: true,
        publicMetadata: { role: persona.role },
      });
      clerkUserId = created.id;
    }

    userIds[persona.role] = clerkUserId;

    const fullName = `${persona.firstName} ${persona.lastName}`;

    if (persona.role === "doctor") {
      await db.doctor.deleteMany({
        where: { email: persona.email, id: { not: clerkUserId } },
      });
      await db.doctor.upsert({
        where: { id: clerkUserId },
        update: {
          email: persona.email,
          name: `Dr. ${fullName}`,
          specialization: persona.specialization ?? "Cardiology",
          department: persona.department ?? "Cardiology",
          phone: persona.phone,
          availability_status: "AVAILABLE",
        },
        create: {
          id: clerkUserId,
          email: persona.email,
          name: `Dr. ${fullName}`,
          specialization: persona.specialization ?? "Cardiology",
          license_number: "E2E-PRC-0001",
          phone: persona.phone,
          address: "Hygieia Medical Center, Wing A",
          department: persona.department ?? "Cardiology",
          availability_status: "AVAILABLE",
          type: JOBTYPE.FULL,
          colorCode: "#0F766E",
        },
      });

      await db.workingDays.deleteMany({ where: { doctor_id: clerkUserId } });
      await db.workingDays.createMany({
        data: WORKING_DAYS.map((day) => ({
          doctor_id: clerkUserId,
          day,
          start_time: "08:00",
          close_time: "17:00",
        })),
      });
    } else if (persona.role === "patient") {
      await db.patient.deleteMany({
        where: { email: persona.email, id: { not: clerkUserId } },
      });
      await db.patient.upsert({
        where: { id: clerkUserId },
        update: {
          email: persona.email,
          first_name: persona.firstName,
          last_name: persona.lastName,
          phone: persona.phone,
        },
        create: {
          id: clerkUserId,
          email: persona.email,
          first_name: persona.firstName,
          last_name: persona.lastName,
          date_of_birth: new Date("1995-05-15T00:00:00.000Z"),
          gender: Gender.FEMALE,
          phone: persona.phone,
          marital_status: "Single",
          address: "123 E2E Test Avenue, Quezon City",
          emergency_contact_name: "E2E Emergency Contact",
          emergency_contact_number: "+639171000099",
          relation: "Sibling",
          blood_group: "O+",
          allergies: "None",
          medical_conditions: "None",
          privacy_consent: true,
          service_consent: true,
          medical_consent: true,
          colorCode: "#0284C7",
        },
      });
    } else {
      const staffRole = STAFF_ROLE_MAP[persona.role];
      await db.staff.deleteMany({
        where: { email: persona.email, id: { not: clerkUserId } },
      });
      await db.staff.upsert({
        where: { id: clerkUserId },
        update: {
          email: persona.email,
          name: fullName,
          phone: persona.phone,
          department: persona.department ?? "Operations",
          role: staffRole,
          status: Status.ACTIVE,
        },
        create: {
          id: clerkUserId,
          email: persona.email,
          name: fullName,
          phone: persona.phone,
          address: "Hygieia Medical Center",
          department: persona.department ?? "Operations",
          license_number: `E2E-STF-${persona.role.toUpperCase()}`,
          role: staffRole,
          status: Status.ACTIVE,
          colorCode: "#475569",
        },
      });
    }
  }

  const serviceCount = await db.services.count();
  if (serviceCount === 0) {
    await db.services.create({
      data: {
        service_name: "General Consultation",
        description: "Baseline clinical consultation service",
        price: 500,
      },
    });
  }

  console.log(
    `[E2E seed] Provisioned ${E2E_PERSONAS.length} personas across Clerk and Postgres.`
  );
  return userIds;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const isCleanup = process.argv.includes("--cleanup");
  const runner = isCleanup ? cleanupE2ERecords : seedE2EPersonas;
  runner()
    .then(async () => {
      await db.$disconnect();
      process.exit(0);
    })
    .catch(async (error) => {
      const clerkErrors =
        typeof error === "object" && error !== null && "errors" in error
          ? (error as { errors?: Array<{ code?: string; message?: string; longMessage?: string }> }).errors
          : undefined;
      console.error(
        "[E2E script error]",
        error instanceof Error ? error.message : String(error),
        clerkErrors ? JSON.stringify(clerkErrors) : ""
      );
      await db.$disconnect();
      process.exit(1);
    });
}
