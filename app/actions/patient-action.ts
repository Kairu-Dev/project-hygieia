"use server";

import {
  isAuthorizationError,
  requireAuth,
  requirePatientOwnershipOrRoles,
} from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { PatientFormSchema } from "@/lib/validation";
import { clerkClient } from "@clerk/nextjs/server";

export async function updatePatient(data: unknown, pid: string) {
  try {
    await requirePatientOwnershipOrRoles(pid, ["admin", "doctor", "nurse"]);

    const validateData = PatientFormSchema.safeParse(data);
    if (!validateData.success) {
      return {
        success: false,
        error: true,
        msg: "Provide all required fields",
      };
    }

    const patientData = validateData.data;

    const client = await clerkClient();
    await client.users.updateUser(pid, {
      firstName: patientData.first_name,
      lastName: patientData.last_name,
    });

    await db.patient.update({
      data: { ...patientData },
      where: { id: pid },
    });

    return {
      success: true,
      error: false,
      msg: "Patient info updated successfully",
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: true, msg: error.message };
    }

    logServerError("actions.patient.updatePatient", error);
    return { success: false, error: true, msg: "Failed to update patient info" };
  }
}

export async function createNewPatient(data: unknown, pid: string) {
  try {
    const authCtx = await requireAuth();

    if (pid === "new-patient" && authCtx.role !== "admin") {
      return { success: false, error: true, msg: "Forbidden" };
    }

    if (pid !== "new-patient" && authCtx.userId !== pid && authCtx.role !== "admin") {
      return { success: false, error: true, msg: "Forbidden" };
    }

    const validateData = PatientFormSchema.safeParse(data);
    if (!validateData.success) {
      return {
        success: false,
        error: true,
        msg: "Provide all required fields",
      };
    }

    const patientData = validateData.data;
    let patientId = pid;

    const existingPatient = await db.patient.findUnique({
      where: { email: patientData.email },
      select: { id: true },
    });

    if (existingPatient) {
      if (authCtx.role !== "admin" && existingPatient.id !== authCtx.userId) {
        return { success: false, error: true, msg: "Email already in use" };
      }

      await db.patient.update({
        where: { email: patientData.email },
        data: {
          ...patientData,
          id: patientId === "new-patient" ? existingPatient.id : patientId,
        },
      });

      const client = await clerkClient();
      await client.users.updateUser(
        patientId === "new-patient" ? existingPatient.id : patientId,
        { publicMetadata: { role: "patient" } }
      );

      return {
        success: true,
        error: false,
        msg: "Patient information updated successfully",
      };
    }

    const client = await clerkClient();
    if (pid === "new-patient") {
      const user = await client.users.createUser({
        emailAddress: [patientData.email],
        password: patientData.phone,
        firstName: patientData.first_name,
        lastName: patientData.last_name,
        publicMetadata: { role: "patient" },
      });
      patientId = user.id;
    } else {
      await client.users.updateUser(pid, {
        publicMetadata: { role: "patient" },
      });
    }

    await db.patient.create({
      data: {
        ...patientData,
        id: patientId,
      },
    });

    return { success: true, error: false, msg: "Patient created successfully" };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: true, msg: error.message };
    }

    logServerError("actions.patient.createNewPatient", error);
    return { success: false, error: true, msg: "Failed to save patient info" };
  }
}
