import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    await requireAuth();
    return NextResponse.json(
      {
        error:
          "Direct card payment method relay is disabled. Use PayMongo hosted checkout.",
      },
      { status: 410 }
    );
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
