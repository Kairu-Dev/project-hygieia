import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import { isE2ETestMode } from "@/lib/e2e-mode";
import { logServerError } from "@/lib/logger";
import { getPaymongoAuthHeader } from "@/lib/paymongo";
import { NextResponse } from "next/server";

const ALLOWED_METHODS = new Set(["card", "gcash", "grab_pay"]);

export async function POST(request: Request) {
  try {
    await requireAuth();

    const body = (await request.json()) as {
      amount?: number;
      paymentId?: number | string;
      description?: string;
      referenceNumber?: string;
      paymentMethod?: string;
      successUrl?: string;
      cancelUrl?: string;
      billing?: {
        name?: string;
        email?: string;
        phone?: string;
      };
    };

    const amount = Number(body.amount);
    const paymentMethod = body.paymentMethod ?? "";
    if (
      !Number.isInteger(amount) ||
      amount <= 0 ||
      !ALLOWED_METHODS.has(paymentMethod) ||
      !body.successUrl ||
      !body.cancelUrl
    ) {
      return NextResponse.json(
        { error: "Missing or invalid checkout session fields" },
        { status: 400 }
      );
    }

    if (isE2ETestMode()) {
      const mockUrl = new URL(body.successUrl);
      mockUrl.searchParams.set("mock", "e2e");
      return NextResponse.json(
        {
          body: {
            data: {
              id: "cs_e2e_mock",
              type: "checkout_session",
              attributes: {
                checkout_url: mockUrl.toString(),
                reference_number: body.referenceNumber || "E2E-MOCK",
                status: "active",
              },
            },
          },
        },
        { status: 200 }
      );
    }

    const secret = process.env.PAYMONGO_SECRET;
    if (!secret) {
      logServerError(
        "api.payments.createCheckoutSession.config",
        new Error("Missing PAYMONGO_SECRET")
      );
      return NextResponse.json(
        { error: "Payment gateway is not configured" },
        { status: 500 }
      );
    }

    const metadata: Record<string, string> = {};
    if (body.paymentId !== undefined && body.paymentId !== null && String(body.paymentId).trim() !== "") {
      metadata.payment_id = String(body.paymentId).trim();
    }
    if (
      body.referenceNumber !== undefined &&
      body.referenceNumber !== null &&
      String(body.referenceNumber).trim() !== ""
    ) {
      metadata.receipt_number = String(body.referenceNumber).trim();
    }

    const response = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: getPaymongoAuthHeader(secret),
      },
      body: JSON.stringify({
        data: {
          attributes: {
            billing: {
              name: body.billing?.name || undefined,
              email: body.billing?.email || undefined,
              phone: body.billing?.phone || undefined,
            },
            send_email_receipt: true,
            show_description: true,
            show_line_items: true,
            description: body.description || "Clinic payment",
            reference_number: body.referenceNumber || undefined,
            ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
            line_items: [
              {
                currency: "PHP",
                amount,
                name: body.description || "Clinic Bill Payment",
                quantity: 1,
              },
            ],
            payment_method_types: [paymentMethod],
            success_url: body.successUrl,
            cancel_url: body.cancelUrl,
          },
        },
      }),
    });

    const result = await response.json();

    if (result.errors || !response.ok) {
      return NextResponse.json(
        { error: "Failed to create checkout session" },
        { status: 400 }
      );
    }

    return NextResponse.json({ body: result }, { status: 200 });
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    logServerError("api.payments.createCheckoutSession", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
