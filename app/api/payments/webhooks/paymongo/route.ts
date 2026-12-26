import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { getPaymongoAuthHeader, validatePaymongoWebhook } from "@/lib/paymongo";
import { PaymentStatus } from "@prisma/client";
import { NextResponse } from "next/server";

interface PaymongoResourceAttributes {
  amount?: number;
  description?: string;
  reference_number?: string;
  metadata?: Record<string, unknown>;
  payments?: Array<{
    attributes?: {
      amount?: number;
      status?: string;
      metadata?: Record<string, unknown>;
    };
  }>;
  line_items?: Array<{
    amount?: number;
    quantity?: number;
  }>;
}

const MAX_PG_INT = 2_147_483_647;

interface PaymongoWebhookPayload {
  data?: {
    attributes?: {
      type?: string;
      data?: {
        id?: string;
        type?: string;
        attributes?: PaymongoResourceAttributes;
      };
    };
  };
}

function parsePositiveInt(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const str = String(value).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 && num <= MAX_PG_INT ? num : null;
}

function extractReceiptFromDescription(description?: string): number | null {
  if (!description) return null;
  const match = description.match(/Receipt\s*#(\d+)/i);
  return match ? parsePositiveInt(match[1]) : null;
}

function extractSettlementTarget(
  eventType: string,
  attributes?: PaymongoResourceAttributes
): { paymentId: number | null; receiptNumber: number | null; amountCentavos: number } | null {
  if (!attributes) return null;

  const payments = Array.isArray(attributes.payments) ? attributes.payments : [];
  const paidPayments = payments.filter(
    (entry) =>
      entry?.attributes?.status === undefined || entry.attributes.status === "paid"
  );
  const metadata = attributes.metadata ?? {};
  const paymentMetadata = paidPayments[0]?.attributes?.metadata ?? {};
  const paymentId =
    parsePositiveInt(metadata.payment_id) ??
    parsePositiveInt(paymentMetadata.payment_id);
  const receiptNumber =
    parsePositiveInt(attributes.reference_number) ??
    parsePositiveInt(metadata.receipt_number) ??
    parsePositiveInt(paymentMetadata.receipt_number) ??
    extractReceiptFromDescription(attributes.description);

  let amountCentavos = 0;
  if (eventType === "checkout_session.payment.paid") {
    if (payments.length > 0) {
      amountCentavos = paidPayments.reduce((sum, entry) => {
        const amt = Number(entry?.attributes?.amount ?? 0);
        return Number.isFinite(amt) && amt > 0 ? sum + amt : sum;
      }, 0);
    } else {
      amountCentavos = (attributes.line_items ?? []).reduce((sum, item) => {
        const amt = Number(item?.amount ?? 0);
        const qty = Number(item?.quantity ?? 1);
        return Number.isFinite(amt) && amt > 0 && Number.isFinite(qty) && qty > 0
          ? sum + amt * qty
          : sum;
      }, 0);
    }
  } else if (eventType === "payment.paid") {
    const amt = Number(attributes.amount ?? 0);
    amountCentavos = Number.isFinite(amt) && amt > 0 ? amt : 0;
  }

  if ((!paymentId && !receiptNumber) || amountCentavos <= 0) {
    return null;
  }

  return { paymentId, receiptNumber, amountCentavos };
}

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.WEBHOOK_SECRET;
    if (!webhookSecret) {
      logServerError("api.payments.webhook.config", new Error("Missing WEBHOOK_SECRET"));
      return NextResponse.json(
        { error: "Server not configured for webhooks" },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("paymongo-signature") || "";

    const isValid = validatePaymongoWebhook(rawBody, signature, webhookSecret);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    let parsed: PaymongoWebhookPayload;
    try {
      parsed = JSON.parse(rawBody) as PaymongoWebhookPayload;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const eventType = parsed.data?.attributes?.type;
    const resource = parsed.data?.attributes?.data;

    if (eventType === "source.chargeable" && resource?.id && resource?.type) {
      await createPaymentFromSource(
        resource.id,
        resource.type,
        resource.attributes?.amount ?? 0,
        resource.attributes?.description
      );
      return NextResponse.json({ success: true }, { status: 200 });
    }

    if (
      eventType === "checkout_session.payment.paid" ||
      eventType === "payment.paid"
    ) {
      const target = extractSettlementTarget(eventType, resource?.attributes);
      if (!target) {
        return NextResponse.json({ success: true, ignored: true }, { status: 200 });
      }

      const outcome = await db.$transaction(async (tx) => {
        const currentPayment = target.paymentId
          ? await tx.payment.findUnique({ where: { id: target.paymentId } })
          : target.receiptNumber
            ? await tx.payment.findFirst({
                where: { receipt_number: target.receiptNumber },
                orderBy: { id: "desc" },
              })
            : null;

        if (!currentPayment) {
          return { ignored: true as const };
        }

        if (currentPayment.status === PaymentStatus.PAID) {
          return { alreadyPaid: true as const };
        }

        const payableCentavos = Math.max(
          0,
          Math.round((currentPayment.total_amount - currentPayment.discount) * 100)
        );
        const existingPaidCentavos = Math.max(
          0,
          Math.round(currentPayment.amount_paid * 100)
        );
        const incomingCentavos = Math.round(target.amountCentavos);
        const newPaidCentavos = Math.min(
          payableCentavos,
          existingPaidCentavos + incomingCentavos
        );
        const newAmountPaid = newPaidCentavos / 100;

        let newStatus: PaymentStatus = currentPayment.status;
        if (newPaidCentavos >= payableCentavos) {
          newStatus = PaymentStatus.PAID;
        } else if (newPaidCentavos > 0) {
          newStatus = PaymentStatus.PART;
        }

        const updated = await tx.payment.updateMany({
          where: {
            id: currentPayment.id,
            status: { not: PaymentStatus.PAID },
          },
          data: {
            amount_paid: newAmountPaid,
            status: newStatus,
            payment_method: "CARD",
            payment_date: new Date(),
          },
        });

        if (updated.count === 0) {
          return { alreadyPaid: true as const };
        }

        return { settled: true as const };
      });

      return NextResponse.json({ success: true, ...outcome }, { status: 200 });
    }

    return NextResponse.json({ success: true, ignored: true }, { status: 200 });
  } catch (error) {
    logServerError("api.payments.webhook", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

async function createPaymentFromSource(
  sourceId: string,
  sourceType: string,
  amount: number,
  description?: string
): Promise<boolean> {
  try {
    const secret = process.env.PAYMONGO_SECRET;
    if (!secret) {
      return false;
    }

    const response = await fetch("https://api.paymongo.com/v1/payments", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: getPaymongoAuthHeader(secret),
      },
      body: JSON.stringify({
        data: {
          attributes: {
            amount,
            source: { id: sourceId, type: sourceType },
            currency: "PHP",
            description: description || "Clinic payment",
          },
        },
      }),
    });

    if (!response.ok) {
      logServerError("api.payments.webhook.source", new Error("PayMongo rejected payment"), {
        status: response.status,
      });
      return false;
    }

    return true;
  } catch (error) {
    logServerError("api.payments.webhook.source", error);
    return false;
  }
}
