"use server";

import { ReviewFormValues } from "@/components/dialogs/review-form";
import {
  isAuthorizationError,
  requireAuth,
  requireRole,
} from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";

export type DeleteEntityType =
  | "doctor"
  | "staff"
  | "patient"
  | "payment"
  | "bill"
  | "service"
  | "auditLog";

export async function deleteDataById(
  id: string,
  deleteType: DeleteEntityType
) {
  try {
    await requireRole(["admin"]);

    switch (deleteType) {
      case "doctor":
        await db.doctor.delete({ where: { id } });
        break;
      case "staff":
        await db.staff.delete({ where: { id } });
        break;
      case "patient":
        await db.patient.delete({ where: { id } });
        break;
      case "payment":
        await db.payment.delete({ where: { id: Number(id) } });
        break;
      case "bill": {
        const billId = Number(id);
        await db.$transaction(async (tx) => {
          const bill = await tx.patientBills.findUnique({
            where: { id: billId },
            select: { bill_id: true },
          });

          if (!bill) {
            return;
          }

          await tx.patientBills.delete({ where: { id: billId } });

          const payment = await tx.payment.findUnique({
            where: { id: bill.bill_id },
            include: { bills: true },
          });

          if (!payment) {
            return;
          }

          const newTotalBills = payment.bills.reduce(
            (sum, item) => sum + item.total_cost,
            0
          );

          const discountRatio =
            payment.total_amount > 0 && payment.discount > 0
              ? payment.discount / payment.total_amount
              : 0;
          const newDiscountAmount = newTotalBills * discountRatio;
          const netTotal = Math.max(0, newTotalBills - newDiscountAmount);

          await tx.payment.update({
            where: { id: payment.id },
            data: {
              total_amount: newTotalBills,
              discount: newDiscountAmount,
              amount_paid: Math.min(payment.amount_paid, netTotal),
            },
          });
        });
        break;
      }
      case "service":
        await db.services.delete({ where: { id: Number(id) } });
        break;
      case "auditLog":
        await db.auditLog.delete({ where: { id: Number(id) } });
        break;
    }

    if (
      deleteType === "staff" ||
      deleteType === "patient" ||
      deleteType === "doctor"
    ) {
      const client = await clerkClient();
      await client.users.deleteUser(id);
    }

    return {
      success: true,
      message: "Data deleted successfully",
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        message: error.message,
        status: error.status,
      };
    }

    logServerError("actions.general.deleteDataById", error, { deleteType });

    return {
      success: false,
      message: "Internal Server Error",
      status: 500,
    };
  }
}

export async function createReview(values: ReviewFormValues) {
  try {
    const authCtx = await requireAuth();

    const localReviewSchema = z.object({
      patient_id: z.string().optional(),
      staff_id: z.string().min(1, "Staff member is required"),
      rating: z.number({ error: "Please select a rating from 1 to 5" }).min(1, "Please select a rating from 1 to 5").max(5),
      comment: z
        .string({ error: "Please enter your review comment" })
        .min(1, "Review must be at least 1 character long")
        .max(500, "Review must not exceed 500 characters"),
    });

    const validationResult = localReviewSchema.safeParse(values);

    if (!validationResult.success) {
      return {
        success: false,
        message: "Validation failed",
        errors: validationResult.error.flatten(),
        status: 400,
      };
    }

    const effectivePatientId =
      authCtx.role === "admin" && validationResult.data.patient_id
        ? validationResult.data.patient_id
        : authCtx.userId;

    await db.rating.create({
      data: {
        staff_id: validationResult.data.staff_id,
        rating: validationResult.data.rating,
        comment: validationResult.data.comment,
        patient_id: effectivePatientId,
      },
    });

    return {
      success: true,
      message: "Review created successfully",
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        message: error.message,
        status: error.status,
      };
    }

    logServerError("actions.general.createReview", error);

    return {
      success: false,
      message: "Internal Server Error",
      status: 500,
    };
  }
}
