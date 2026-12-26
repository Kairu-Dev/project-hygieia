import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import { logServerError } from "@/lib/logger";
import { getPaymongoAuthHeader } from "@/lib/paymongo";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const secret = process.env.PAYMONGO_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "Payment gateway is not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();

    const response = await fetch("https://api.paymongo.com/v1/sources", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: getPaymongoAuthHeader(secret),
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();

    if (result.errors || !response.ok) {
      return NextResponse.json(
        { error: "Failed to create payment source" },
        { status: 400 }
      );
    }

    return NextResponse.json({ body: result }, { status: 200 });
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    logServerError("api.payments.createSource", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
