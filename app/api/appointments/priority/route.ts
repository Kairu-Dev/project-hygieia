import {
  isAuthorizationError,
  requirePatientOwnershipOrRoles,
  requireRole,
} from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { PriorityLevel } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    const body = await request.json();
    const { 
      patientId, 
      condition, 
      appointmentType, 
      priorityScore, 
      priorityLevel, 
      notes, 
      manualOverride,
      appointmentId  // Optional: can link to an existing appointment
    } = body;

    // Validate required fields
    if (!patientId || priorityScore === undefined || !priorityLevel) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    const numericScore = Number(priorityScore);
    if (!Number.isFinite(numericScore)) {
      return NextResponse.json(
        { success: false, message: "Invalid priority score" },
        { status: 400 }
      );
    }
    const clampedScore = Math.max(0, Math.min(100, Math.round(numericScore)));

    // Normalize the priority level input
    const normalizedPriorityLevel = String(priorityLevel).toUpperCase() as PriorityLevel;
    if (!['NORMAL', 'URGENT', 'EMERGENCY'].includes(normalizedPriorityLevel)) {
      return NextResponse.json(
        { success: false, message: "Invalid priority level" },
        { status: 400 }
      );
    }

    let priorityAssessment;

    if (appointmentId) {
      // If appointmentId provided, update the appointment's priority and create/update assessment
      const appointment = await db.appointment.findUnique({
        where: { id: appointmentId }
      });

      if (!appointment) {
        return NextResponse.json(
          { success: false, message: "Appointment not found" },
          { status: 404 }
        );
      }

      // Update appointment with priority information
      await db.appointment.update({
        where: { id: appointmentId },
        data: {
          priority_level: normalizedPriorityLevel,
          priority_score: clampedScore,
          priority_override: manualOverride
        }
      });

      // Check if there's an existing priority assessment for this appointment
      const existingAssessment = await db.priorityAssessment.findUnique({
        where: { appointment_id: appointmentId }
      });

      if (existingAssessment) {
        // Update existing assessment
        priorityAssessment = await db.priorityAssessment.update({
          where: { id: existingAssessment.id },
          data: {
            condition,
            appointment_type: appointmentType,
            priority_score: clampedScore,
            priority_level: normalizedPriorityLevel,
            notes,
            manual_override: manualOverride
          }
        });
      } else {
        // Create new assessment linked to appointment
        priorityAssessment = await db.priorityAssessment.create({
          data: {
            appointment_id: appointmentId,
            patient_id: patientId,
            condition: condition || "",
            appointment_type: appointmentType || "General",
            priority_score: clampedScore,
            priority_level: normalizedPriorityLevel,
            notes,
            manual_override: manualOverride
          }
        });
      }
    } else {
      // Create a new appointment entry with priority information
      const appointment = await db.appointment.create({
        data: {
          patient_id: patientId,
          doctor_id: "placeholder", // This will need to be updated later
          appointment_date: new Date(),
          time: "00:00",
          type: appointmentType || "General",
          status: "PENDING",
          priority_level: normalizedPriorityLevel,
          priority_score: clampedScore,
          priority_override: manualOverride
        }
      });

      // Create new assessment linked to the new appointment
      priorityAssessment = await db.priorityAssessment.create({
        data: {
          appointment_id: appointment.id,
          patient_id: patientId,
          condition: condition || "",
          appointment_type: appointmentType || "General",
          priority_score: clampedScore,
          priority_level: normalizedPriorityLevel,
          notes,
          manual_override: manualOverride
        }
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: "Priority assessment created", 
      data: priorityAssessment 
    });

  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status }
      );
    }
    logServerError("api.appointments.priority.post", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve priority assessments for a patient
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const patientId = url.searchParams.get("patientId");
    const appointmentId = url.searchParams.get("appointmentId");

    if (!patientId && !appointmentId) {
      return NextResponse.json(
        { success: false, message: "Patient ID or Appointment ID required" },
        { status: 400 }
      );
    }

    if (patientId) {
      await requirePatientOwnershipOrRoles(patientId, ["admin", "doctor", "nurse"]);
    } else {
      await requireRole(["admin", "doctor", "nurse"]);
    }

    const query: { patient_id?: string; appointment_id?: number } = {};
    
    if (patientId) {
      query.patient_id = patientId;
    }
    
    if (appointmentId) {
      const parsedAppointmentId = Number(appointmentId);
      if (!Number.isInteger(parsedAppointmentId) || parsedAppointmentId <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid appointment ID" },
          { status: 400 }
        );
      }
      query.appointment_id = parsedAppointmentId;
    }

    const priorityAssessments = await db.priorityAssessment.findMany({
      where: query,
      orderBy: {
        created_at: "desc"
      },
      include: {
        appointment: {
          select: {
            type: true,
            status: true,
            appointment_date: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      data: priorityAssessments 
    });

  } catch (error) {
    if (isAuthorizationError(error)) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status }
      );
    }
    logServerError("api.appointments.priority.get", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}