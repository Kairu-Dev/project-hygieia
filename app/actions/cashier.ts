"use server";

import { revalidatePath } from "next/cache";
import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import {
  buildSoaNumber,
  calculateEsoaBreakdown,
  resolveEsoaPaymentStatus,
  round2,
  type EsoaDiscountType,
} from "@/lib/esoa";
import { logServerError } from "@/lib/logger";
import {
  AddCashierBillItemSchema,
  EsoaAdjustmentSchema,
  RecordPaymentTenderSchema,
} from "@/lib/validation";

export async function applyEsoaAdjustments(input: {
  paymentId: number;
  discountType: EsoaDiscountType;
  oscaPwdId?: string;
  clinicDiscount?: number;
  philhealthAmount?: number;
  hmoProvider?: string;
  hmoLoaNumber?: string;
  hmoCoveredAmount?: number;
}) {
  try {
    await requireRole(["cashier", "admin"]);

    const parsed = EsoaAdjustmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid e-SOA adjustment",
        status: 400,
      };
    }

    const data = parsed.data;
    const payment = await db.payment.findUnique({
      where: { id: data.paymentId },
      include: {
        bills: { select: { total_cost: true } },
        tenders: { select: { amount: true } },
      },
    });

    if (!payment) {
      return { success: false, error: "Invoice not found", status: 404 };
    }

    const grossAmount =
      payment.bills.length > 0
        ? payment.bills.reduce((sum, b) => sum + b.total_cost, 0)
        : payment.total_amount;
    const amountPaid =
      payment.tenders.length > 0
        ? payment.tenders.reduce((sum, t) => sum + t.amount, 0)
        : payment.amount_paid;

    const breakdown = calculateEsoaBreakdown({
      grossAmount,
      discountType: data.discountType,
      clinicDiscount: data.clinicDiscount,
      philhealthAmount: data.philhealthAmount,
      hmoCoveredAmount: data.hmoCoveredAmount,
      amountPaid,
    });

    const nextStatus = resolveEsoaPaymentStatus(
      breakdown.netPayable,
      amountPaid,
      grossAmount
    );

    const updated = await db.payment.update({
      where: { id: data.paymentId },
      data: {
        discount_type: data.discountType,
        osca_pwd_id:
          data.discountType === "SENIOR_CITIZEN" || data.discountType === "PWD"
            ? data.oscaPwdId?.trim() || null
            : null,
        discount: breakdown.statutoryDiscount,
        vat_exempt_amount: breakdown.vatExemptAmount,
        philhealth_amount: breakdown.philhealthAmount,
        hmo_provider: data.hmoProvider?.trim() || null,
        hmo_loa_number: data.hmoLoaNumber?.trim() || null,
        hmo_covered_amount: breakdown.hmoCoveredAmount,
        total_amount: grossAmount,
        amount_paid: round2(amountPaid),
        status: nextStatus,
        soa_number: payment.soa_number ?? buildSoaNumber(payment.id, payment.bill_date),
      },
    });

    revalidatePath("/cashier");
    revalidatePath(`/record/payments/${data.paymentId}`);
    revalidatePath("/record/billing");

    return {
      success: true,
      message: "e-SOA adjustments saved",
      data: { payment: updated, breakdown },
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.cashier.applyEsoaAdjustments", error);
    return {
      success: false,
      error: "Failed to save e-SOA adjustments",
      status: 500,
    };
  }
}

export async function recordPaymentTender(input: {
  paymentId: number;
  method: "CASH" | "CARD" | "GCASH" | "MAYA" | "BANK_TRANSFER";
  amount: number;
  referenceNo?: string;
}) {
  try {
    await requireRole(["cashier", "admin"]);

    const parsed = RecordPaymentTenderSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid payment tender",
        status: 400,
      };
    }

    const { paymentId, method, amount, referenceNo } = parsed.data;
    const roundedAmount = round2(amount);

    const txResult = await db.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
          bills: { select: { total_cost: true } },
          tenders: { select: { amount: true } },
        },
      });

      if (!payment) {
        return { error: "Invoice not found", status: 404 as const };
      }

      const grossAmount =
        payment.bills.length > 0
          ? payment.bills.reduce((sum, b) => sum + b.total_cost, 0)
          : payment.total_amount;
      const existingPaid =
        payment.tenders.length > 0
          ? payment.tenders.reduce((sum, t) => sum + t.amount, 0)
          : payment.amount_paid;

      const discountType = payment.discount_type as EsoaDiscountType;
      const preBreakdown = calculateEsoaBreakdown({
        grossAmount,
        discountType,
        clinicDiscount: discountType === "CLINIC" ? payment.discount : 0,
        philhealthAmount: payment.philhealth_amount,
        hmoCoveredAmount: payment.hmo_covered_amount,
        amountPaid: existingPaid,
      });

      if (preBreakdown.balanceDue <= 0) {
        return { error: "Invoice is already settled", status: 400 as const };
      }

      if (roundedAmount > round2(preBreakdown.balanceDue + 0.005)) {
        return {
          error: "Tender amount exceeds remaining balance due",
          status: 400 as const,
        };
      }

      const tender = await tx.paymentTender.create({
        data: {
          payment_id: paymentId,
          method,
          amount: roundedAmount,
          reference_no: referenceNo?.trim() || null,
          paid_at: new Date(),
        },
      });

      const nextAmountPaid = round2(existingPaid + roundedAmount);
      const nextStatus = resolveEsoaPaymentStatus(
        preBreakdown.netPayable,
        nextAmountPaid,
        grossAmount
      );

      const updated = await tx.payment.update({
        where: { id: paymentId },
        data: {
          amount_paid: nextAmountPaid,
          payment_method: method,
          status: nextStatus,
          payment_date: new Date(),
          soa_number: payment.soa_number ?? buildSoaNumber(payment.id, payment.bill_date),
        },
      });

      return { tender, updated, status: 200 as const };
    });

    if ("error" in txResult) {
      return { success: false, error: txResult.error, status: txResult.status };
    }

    revalidatePath("/cashier");
    revalidatePath(`/record/payments/${paymentId}`);
    revalidatePath("/record/billing");

    return {
      success: true,
      message:
        txResult.updated.status === "PAID"
          ? "Invoice settled in full"
          : "Partial tender recorded",
      data: { tender: txResult.tender, payment: txResult.updated },
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.cashier.recordPaymentTender", error);
    return {
      success: false,
      error: "Failed to record payment tender",
      status: 500,
    };
  }
}

async function recalculatePaymentTotalsTx(
  tx: Parameters<Parameters<typeof db.$transaction>[0]>[0],
  paymentId: number
) {
  const payment = await tx.payment.findUnique({
    where: { id: paymentId },
    include: {
      bills: { select: { total_cost: true } },
      tenders: { select: { amount: true } },
    },
  });
  if (!payment) return;

  const grossAmount = round2(payment.bills.reduce((sum, b) => sum + b.total_cost, 0));
  const amountPaid =
    payment.tenders.length > 0
      ? round2(payment.tenders.reduce((sum, t) => sum + t.amount, 0))
      : round2(payment.amount_paid);
  const discountType = payment.discount_type as EsoaDiscountType;

  const breakdown = calculateEsoaBreakdown({
    grossAmount,
    discountType,
    clinicDiscount: discountType === "CLINIC" ? payment.discount : 0,
    philhealthAmount: payment.philhealth_amount,
    hmoCoveredAmount: payment.hmo_covered_amount,
    amountPaid,
  });

  const nextStatus = resolveEsoaPaymentStatus(
    breakdown.netPayable,
    amountPaid,
    grossAmount
  );

  await tx.payment.update({
    where: { id: paymentId },
    data: {
      total_amount: grossAmount,
      discount: breakdown.statutoryDiscount,
      vat_exempt_amount: breakdown.vatExemptAmount,
      amount_paid: amountPaid,
      status: nextStatus,
    },
  });
}

export async function addBillServiceItem(input: {
  paymentId: number;
  serviceId: number;
  quantity: number;
}) {
  try {
    await requireRole(["cashier", "admin"]);

    const parsed = AddCashierBillItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid bill line item",
        status: 400,
      };
    }

    const { paymentId, serviceId, quantity } = parsed.data;

    const service = await db.services.findUnique({
      where: { id: serviceId },
      select: { id: true, price: true },
    });
    if (!service) {
      return { success: false, error: "Service not found", status: 404 };
    }

    await db.$transaction(async (tx) => {
      await tx.patientBills.create({
        data: {
          bill_id: paymentId,
          service_id: serviceId,
          service_date: new Date(),
          quantity,
          unit_cost: service.price,
          total_cost: round2(service.price * quantity),
        },
      });

      await recalculatePaymentTotalsTx(tx, paymentId);
    });

    revalidatePath("/cashier");
    revalidatePath(`/record/payments/${paymentId}`);
    revalidatePath("/record/billing");
    return { success: true, message: "Line item added", status: 201 };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.cashier.addBillServiceItem", error);
    return { success: false, error: "Failed to add bill item", status: 500 };
  }
}

export async function removeBillServiceItem(billItemId: number, paymentId: number) {
  try {
    await requireRole(["cashier", "admin"]);
    if (
      !Number.isInteger(billItemId) ||
      billItemId <= 0 ||
      !Number.isInteger(paymentId) ||
      paymentId <= 0
    ) {
      return { success: false, error: "Invalid line item or payment ID", status: 400 };
    }

    const removed = await db.$transaction(async (tx) => {
      const deleted = await tx.patientBills.deleteMany({
        where: { id: billItemId, bill_id: paymentId },
      });
      if (deleted.count === 0) return false;
      await recalculatePaymentTotalsTx(tx, paymentId);
      return true;
    });

    if (!removed) {
      return { success: false, error: "Bill line item not found", status: 404 };
    }

    revalidatePath("/cashier");
    revalidatePath(`/record/payments/${paymentId}`);
    revalidatePath("/record/billing");
    return { success: true, message: "Line item removed", status: 200 };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.cashier.removeBillServiceItem", error);
    return { success: false, error: "Failed to remove bill item", status: 500 };
  }
}
