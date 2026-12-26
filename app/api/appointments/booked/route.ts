import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import { logServerError } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const authCtx = await requireAuth();
    const { doctorId, date } = await request.json();

    if (!doctorId || !date) {
      return NextResponse.json(
        { error: "Doctor ID and date are required" },
        { status: 400 }
      );
    }

    const appointmentDate = new Date(date);
    if (Number.isNaN(appointmentDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid appointment date" },
        { status: 400 }
      );
    }
    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const isStaff = ["admin", "doctor", "nurse", "cashier"].includes(authCtx.role);

    const appointments = await prisma.appointment.findMany({
      where: {
        doctor_id: doctorId,
        appointment_date: { gte: startOfDay, lte: endOfDay },
        status: { in: ["PENDING", "SCHEDULED"] },
      },
      select: {
        id: true,
        time: true,
        status: true,
        priority_level: true,
        patient_id: true,
        patient: {
          select: {
            first_name: true,
            last_name: true,
          },
        },
      },
      orderBy: { time: "asc" },
    });

    const bookedAppointments = appointments.map((appointment) => ({
      id: appointment.id,
      time: appointment.time,
      status: appointment.status,
      priority_level: appointment.priority_level,
      ...(isStaff || appointment.patient_id === authCtx.userId
        ? { patient_name: `${appointment.patient.first_name} ${appointment.patient.last_name}` }
        : {}),
    }));

    return NextResponse.json({
      success: true,
      appointments: bookedAppointments,
    });
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    logServerError("api.appointments.booked", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
