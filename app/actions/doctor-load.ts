"use server";

import { isAuthorizationError, requireAuth } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";

export async function getDoctorLoadFactors(doctorIds: string[]) {
  try {
    await requireAuth();

    const loadFactors: Record<string, number> = {};

    const results = await Promise.all(
      doctorIds.map(async (doctorId) => {
        const count = await db.appointment.count({
          where: {
            doctor_id: doctorId,
            status: "PENDING",
          },
        });
        return { doctorId, count };
      })
    );

    results.forEach(({ doctorId, count }) => {
      loadFactors[doctorId] = count;
    });

    return { success: true, loadFactors };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, loadFactors: {} };
    }

    logServerError("actions.doctorLoad.getDoctorLoadFactors", error);
    return { success: false, loadFactors: {} };
  }
}
