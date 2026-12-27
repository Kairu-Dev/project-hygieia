"use server";

import { revalidatePath } from "next/cache";
import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import {
  UpdateLabSpecimenStatusSchema,
  VerifyLabResultSchema,
} from "@/lib/validation";
import { evaluateLabOutOfRange } from "@/lib/lab-utils";

export interface UpdateLabSpecimenStatusInput {
  labTestId: number;
  specimenStatus: "PENDING_COLLECTION" | "COLLECTED" | "PROCESSING" | "VERIFIED";
}

export interface VerifyLabResultInput {
  labTestId: number;
  result: string;
  unit?: string;
  normMin?: number | string | null;
  normMax?: number | string | null;
  isFlagged?: boolean;
  notes?: string;
}

export async function updateLabSpecimenStatus(input: UpdateLabSpecimenStatusInput) {
  try {
    await requireRole(["lab_technician", "admin"]);

    const parsed = UpdateLabSpecimenStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid specimen status request",
        status: 400,
      };
    }

    const { labTestId, specimenStatus } = parsed.data;
    if (specimenStatus === "VERIFIED") {
      return {
        success: false,
        error: "Use result verification to mark a specimen as VERIFIED",
        status: 400,
      };
    }

    const existing = await db.labTest.findUnique({
      where: { id: labTestId },
      select: {
        id: true,
        specimen_status: true,
        medical_record: { select: { patient_id: true } },
      },
    });

    if (!existing) {
      return { success: false, error: "Lab test not found", status: 404 };
    }

    const nextStatus =
      specimenStatus === "PENDING_COLLECTION" ? "PENDING" : "IN_PROGRESS";

    const updated = await db.labTest.update({
      where: { id: labTestId },
      data: {
        specimen_status: specimenStatus,
        status: nextStatus,
      },
      select: { id: true, status: true, specimen_status: true },
    });

    revalidatePath("/lab_technician");
    revalidatePath(`/patient/${existing.medical_record.patient_id}`);

    return {
      success: true,
      message: "Specimen status updated",
      data: updated,
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.lab.updateLabSpecimenStatus", error);
    return {
      success: false,
      error: "Failed to update specimen status",
      status: 500,
    };
  }
}

export async function verifyLabResult(input: VerifyLabResultInput) {
  try {
    const authCtx = await requireRole(["lab_technician", "admin"]);

    const parsed = VerifyLabResultSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid lab result payload",
        status: 400,
      };
    }

    const { labTestId, result, unit, normMin, normMax, isFlagged, notes } =
      parsed.data;

    const existing = await db.labTest.findUnique({
      where: { id: labTestId },
      select: {
        id: true,
        medical_record: { select: { patient_id: true } },
      },
    });

    if (!existing) {
      return { success: false, error: "Lab test not found", status: 404 };
    }

    const staffRow = await db.staff.findUnique({
      where: { id: authCtx.userId },
      select: { id: true },
    });

    const autoFlagged = evaluateLabOutOfRange(result, normMin, normMax);
    const finalFlagged = Boolean(isFlagged) || autoFlagged;

    const updated = await db.labTest.update({
      where: { id: labTestId },
      data: {
        result,
        unit: unit || null,
        norm_min: normMin ?? null,
        norm_max: normMax ?? null,
        notes: notes || null,
        is_flagged: finalFlagged,
        status: "COMPLETED",
        specimen_status: "VERIFIED",
        verified_by_id: staffRow?.id ?? null,
        verified_at: new Date(),
      },
      select: {
        id: true,
        result: true,
        is_flagged: true,
        status: true,
        specimen_status: true,
        verified_by_id: true,
        verified_at: true,
      },
    });

    revalidatePath("/lab_technician");
    revalidatePath(`/patient/${existing.medical_record.patient_id}`);

    return {
      success: true,
      message: finalFlagged
        ? "Result verified and flagged for clinical attention"
        : "Result verified",
      data: updated,
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.lab.verifyLabResult", error);
    return {
      success: false,
      error: "Failed to verify lab result",
      status: 500,
    };
  }
}
