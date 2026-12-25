import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { getDepartments } from "@/utils/services/referral-utils";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    const url = new URL(request.url);
    const patientId = url.searchParams.get("patientId");
    const doctorId = url.searchParams.get("doctorId");

    if (!patientId || !doctorId) {
      return NextResponse.json(
        { error: "Patient ID and Doctor ID are required" },
        { status: 400 }
      );
    }

    const [patientData, doctorData, allDoctors, departmentsData] =
      await Promise.all([
        db.patient.findUnique({ where: { id: patientId } }),
        db.doctor.findUnique({ where: { id: doctorId } }),
        db.doctor.findMany({
          select: {
            id: true,
            name: true,
            specialization: true,
            department: true,
            availability_status: true,
          },
        }),
        getDepartments(),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        patient: patientData,
        currentDoctor: doctorData,
        doctors: allDoctors,
        departments: departmentsData.data || [],
      },
    });
  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }

    logServerError("api.referrals.get", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
