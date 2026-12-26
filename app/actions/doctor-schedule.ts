"use server";

import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";

export async function getDoctorWorkingDays(doctorId: string) {
  try {
    await requireAuth();

    const workingDays = await db.workingDays.findMany({
      where: { doctor_id: doctorId },
      select: {
        id: true,
        doctor_id: true,
        day: true,
        start_time: true,
        close_time: true,
      },
      orderBy: [{ day: "asc" }],
    });

    return {
      success: true,
      workingDays,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return {
        success: false,
        workingDays: [],
        error: error.message,
      };
    }

    logServerError("actions.doctorSchedule.getDoctorWorkingDays", error);
    return {
      success: false,
      workingDays: [],
      error: "Failed to fetch doctor working days",
    };
  }
}
