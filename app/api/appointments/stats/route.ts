import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { AppointmentStatus } from "@prisma/client";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await requireRole(["admin", "doctor", "nurse", "cashier"]);

    const doctorStats = await db.doctor.findMany({
      select: {
        id: true,
        name: true,
        specialization: true,
        _count: {
          select: {
            appointments: {
              where: { status: AppointmentStatus.PENDING },
            },
          },
        },
      },
    });

    const formattedStats = doctorStats.map((doctor) => ({
      doctorId: doctor.id,
      name: doctor.name,
      specialization: doctor.specialization,
      pendingCount: doctor._count.appointments,
    }));

    return NextResponse.json(formattedStats);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    logServerError("api.appointments.stats", error);
    return NextResponse.json(
      { error: "Failed to fetch appointment statistics" },
      { status: 500 }
    );
  }
}
