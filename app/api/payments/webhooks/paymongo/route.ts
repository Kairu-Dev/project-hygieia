import { logServerError } from "@/lib/logger";
import { getPaymongoAuthHeader, validatePaymongoWebhook } from "@/lib/paymongo";
import { NextResponse } from "next/server";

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

    const parsed = JSON.parse(rawBody) as {
      data?: {
        attributes?: {
          type?: string;
          data?: {
            id?: string;
            type?: string;
            attributes?: { amount?: number; description?: string };
          };
        };
      };
    };

    const eventType = parsed.data?.attributes?.type;
    const resource = parsed.data?.attributes?.data;

    if (eventType === "source.chargeable" && resource?.id && resource?.type) {
      await createPaymentFromSource(
        resource.id,
        resource.type,
        resource.attributes?.amount ?? 0,
        resource.attributes?.description
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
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
