"use server";

import { DiagnosisFormData } from "@/components/dialogs/add-diagnosis";
import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import {
  BodyFindingSchema,
  DiagnosisSchema,
  LabTestOrderSchema,
  PatientBillSchema,
  PaymentSchema,
  PrescriptionSchema,
} from "@/lib/validation";
import { revalidatePath } from "next/cache";

export const addDiagnosis = async (
  data: DiagnosisFormData & { icd10_code?: string; status?: "ACTIVE" | "CHRONIC" | "RESOLVED" },
  appointmentId: string
) => {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    const isValid = DiagnosisSchema.safeParse(data);
    if (!isValid.success) {
      return {
        success: false,
        error: "Invalid diagnosis data",
        status: 400,
      };
    }

    const validatedData = isValid.data;

    await db.$transaction(async (tx) => {
      let medicalRecordId = validatedData.medical_id
        ? Number(validatedData.medical_id)
        : null;

      if (!medicalRecordId) {
        const medicalRecord = await tx.medicalRecords.create({
          data: {
            patient_id: validatedData.patient_id,
            doctor_id: validatedData.doctor_id,
            appointment_id: Number(appointmentId),
          },
        });
        medicalRecordId = medicalRecord.id;
      }

      await tx.diagnosis.create({
        data: {
          ...validatedData,
          medical_id: medicalRecordId,
        },
      });
    });

    return {
      success: true,
      message: "Diagnosis added successfully",
      status: 201,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        error: error.message,
        status: error.status,
      };
    }

    logServerError("actions.medical.addDiagnosis", error);
    return {
      success: false,
      error: "Failed to add diagnosis",
      status: 500,
    };
  }
};

export async function addNewBill(data: unknown) {
  try {
    await requireRole(["admin", "doctor", "cashier"]);

    const isValidData = PatientBillSchema.safeParse(data);
    if (!isValidData.success) {
      return {
        success: false,
        error: true,
        msg: "Invalid bill item data",
      };
    }

    const validatedData = isValidData.data;
    const raw = data as { bill_id?: string | number; appointment_id?: string | number };
    const hasBillId =
      raw?.bill_id !== undefined &&
      raw?.bill_id !== null &&
      String(raw.bill_id) !== "" &&
      String(raw.bill_id) !== "undefined";

    await db.$transaction(async (tx) => {
      let billId: number;

      if (!hasBillId) {
        const appointmentId = Number(raw?.appointment_id);
        const info = await tx.appointment.findUnique({
          where: { id: appointmentId },
          select: {
            id: true,
            patient_id: true,
            bills: {
              where: { appointment_id: appointmentId },
              select: { id: true },
            },
          },
        });

        if (!info) {
          throw new Error("Appointment not found");
        }

        if (!info.bills.length) {
          const created = await tx.payment.create({
            data: {
              appointment_id: appointmentId,
              patient_id: info.patient_id,
              bill_date: new Date(),
              payment_date: null,
              discount: 0.0,
              amount_paid: 0.0,
              total_amount: 0.0,
            },
          });
          billId = created.id;
        } else {
          billId = info.bills[0].id;
        }
      } else {
        billId = Number(raw.bill_id);
      }

      await tx.patientBills.create({
        data: {
          bill_id: billId,
          service_id: Number(validatedData.service_id),
          service_date: new Date(validatedData.service_date),
          quantity: Number(validatedData.quantity),
          unit_cost: Number(validatedData.unit_cost),
          total_cost: Number(validatedData.total_cost),
        },
      });
    });

    return {
      success: true,
      error: false,
      msg: "Bill added successfully",
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        error: true,
        msg: "You are not authorized to add a bill",
      };
    }

    logServerError("actions.medical.addNewBill", error);
    return { success: false, error: true, msg: "Internal Server Error" };
  }
}

export async function generateBill(data: unknown) {
  try {
    await requireRole(["admin", "doctor", "cashier"]);

    const isValidData = PaymentSchema.safeParse(data);
    if (!isValidData.success) {
      return {
        success: false,
        error: true,
        msg: "Invalid payment data",
      };
    }

    const validatedData = isValidData.data;
    const totalAmount = Number(validatedData.total_amount);
    const discountPercent = Number(validatedData.discount);
    const discountAmount =
      totalAmount > 0 ? (discountPercent / 100) * totalAmount : 0;

    await db.$transaction(async (tx) => {
      const payment = await tx.payment.update({
        data: {
          bill_date: validatedData.bill_date,
          discount: discountAmount,
          total_amount: totalAmount,
        },
        where: { id: Number(validatedData.id) },
      });

      await tx.appointment.update({
        data: { status: "COMPLETED" },
        where: { id: payment.appointment_id },
      });
    });

    return {
      success: true,
      error: false,
      msg: "Bill generated successfully",
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        error: true,
        msg: "You are not authorized to generate a bill",
      };
    }

    logServerError("actions.medical.generateBill", error);
    return { success: false, error: true, msg: "Internal Server Error" };
  }
}

export async function addBodyFinding(data: unknown) {
  try {
    const ctx = await requireRole(["admin", "doctor", "nurse"]);

    const parsed = BodyFindingSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false as const,
        msg: parsed.error.issues[0]?.message ?? "Invalid body finding data",
      };
    }

    const finding = await db.bodyFinding.create({
      data: {
        ...parsed.data,
        author_id: ctx.userId,
      },
    });

    revalidatePath(`/patient/${parsed.data.patient_id}`);
    return {
      success: true as const,
      msg: "Body finding recorded.",
      finding,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false as const, msg: error.message };
    }
    const { correlationId } = logServerError("actions.medical.addBodyFinding", error);
    return {
      success: false as const,
      msg: "Failed to record body finding.",
      correlationId,
    };
  }
}

export async function resolveBodyFinding(findingId: string) {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    if (!findingId || !findingId.trim()) {
      return { success: false as const, msg: "Invalid finding ID." };
    }

    const updated = await db.bodyFinding.update({
      where: { id: findingId.trim() },
      data: { status: "RESOLVED" },
    });

    revalidatePath(`/patient/${updated.patient_id}`);
    return {
      success: true as const,
      msg: "Finding marked resolved.",
      finding: updated,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false as const, msg: error.message };
    }
    const { correlationId } = logServerError("actions.medical.resolveBodyFinding", error);
    return {
      success: false as const,
      msg: "Failed to resolve body finding.",
      correlationId,
    };
  }
}

export async function addPrescription(data: unknown) {
  try {
    await requireRole(["admin", "doctor"]);

    const parsed = PrescriptionSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false as const,
        msg: parsed.error.issues[0]?.message ?? "Invalid prescription data",
      };
    }

    const prescription = await db.prescription.create({
      data: parsed.data,
    });

    revalidatePath(`/patient/${parsed.data.patient_id}`);
    return {
      success: true as const,
      msg: "Prescription added.",
      prescription,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false as const, msg: error.message };
    }
    const { correlationId } = logServerError("actions.medical.addPrescription", error);
    return {
      success: false as const,
      msg: "Failed to add prescription.",
      correlationId,
    };
  }
}

export async function orderLabTest(data: unknown) {
  try {
    const ctx = await requireRole(["admin", "doctor", "nurse"]);

    const parsed = LabTestOrderSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false as const,
        msg: parsed.error.issues[0]?.message ?? "Invalid lab order data",
      };
    }

    const record = await db.medicalRecords.findUnique({
      where: { id: parsed.data.record_id },
      select: { id: true, patient_id: true, appointment_id: true },
    });

    if (!record) {
      return { success: false as const, msg: "Medical record not found." };
    }

    const labTest = await db.labTest.create({
      data: {
        record_id: parsed.data.record_id,
        service_id: parsed.data.service_id,
        test_date: parsed.data.test_date ?? new Date(),
        status: "PENDING",
        urgency: parsed.data.urgency,
        specimen_status: "PENDING_COLLECTION",
        ordered_by_id: ctx.userId,
        notes: parsed.data.notes,
        unit: parsed.data.unit,
        norm_min: parsed.data.norm_min,
        norm_max: parsed.data.norm_max,
      },
    });

    revalidatePath(`/patient/${record.patient_id}`);
    revalidatePath(`/record/appointments/${record.appointment_id}`);
    return {
      success: true as const,
      msg: "Lab test ordered.",
      labTest,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false as const, msg: error.message };
    }
    const { correlationId } = logServerError("actions.medical.orderLabTest", error);
    return {
      success: false as const,
      msg: "Failed to order lab test.",
      correlationId,
    };
  }
}
