"use server";

import { DiagnosisFormData } from "@/components/dialogs/add-diagnosis";
import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import {
  DiagnosisSchema,
  PatientBillSchema,
  PaymentSchema,
} from "@/lib/validation";

export const addDiagnosis = async (
  data: DiagnosisFormData,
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
              payment_date: new Date(),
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
