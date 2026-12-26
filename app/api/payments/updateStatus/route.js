import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await requireRole(["admin", "cashier"]);

    const { paymentId, method, amount } = await request.json();
    const numericPaymentId = Number(paymentId);
    const numericAmount = Number(amount);

    if (
      !Number.isInteger(numericPaymentId) ||
      numericPaymentId <= 0 ||
      !method ||
      amount === undefined ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return NextResponse.json(
        { success: false, error: "Missing or invalid required fields" },
        { status: 400 }
      );
    }

    const updatedPayment = await db.$transaction(async (tx) => {
      const currentPayment = await tx.payment.findUnique({
        where: { id: numericPaymentId },
      });

      if (!currentPayment) {
        return null;
      }

      const payableAmount = Math.max(
        0,
        currentPayment.total_amount - currentPayment.discount
      );
      const newAmountPaid = Math.min(
        currentPayment.amount_paid + numericAmount,
        payableAmount
      );

      let newStatus = currentPayment.status;
      if (newAmountPaid >= payableAmount) {
        newStatus = "PAID";
      } else if (newAmountPaid > 0) {
        newStatus = "PART";
      }

      return tx.payment.update({
        where: { id: currentPayment.id },
        data: {
          amount_paid: newAmountPaid,
          status: newStatus,
          payment_method: method,
          payment_date: new Date(),
        },
      });
    });

    if (!updatedPayment) {
      return NextResponse.json(
        { success: false, error: "Payment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: updatedPayment },
      { status: 200 }
    );
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }

    logServerError("api.payments.updateStatus", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
