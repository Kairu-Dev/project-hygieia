import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await requireAuth();

    const doctors = await db.doctor.findMany({
      select: {
        id: true,
        name: true,
        specialization: true,
        department: true,
      },
    });

    return NextResponse.json(doctors);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    logServerError("api.doctors.get", error);
    return NextResponse.json(
      { error: "Failed to fetch doctors" },
      { status: 500 }
    );
  }
}
