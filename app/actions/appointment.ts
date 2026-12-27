"use server";

import { VitalSignsFormData } from "@/components/dialogs/add-vital-signs";
import {
  isAuthorizationError,
  requireAuth,
  requirePatientOwnershipOrRoles,
  requireRole,
} from "@/lib/auth-guard";
import db from "@/lib/db";
import { sendAppointmentEmail } from "@/lib/email-service";
import { logServerError } from "@/lib/logger";
import {
  AppointmentSchema,
  RescheduleAppointmentSchema,
  TriageOverrideSchema,
  VitalSignsSchema,
} from "@/lib/validation";
import {
  AppointmentStatus,
  PriorityLevel,
  Prisma,
} from "@prisma/client";
import { revalidatePath } from "next/cache";

type AppointmentWithRelations = {
  id: string | number;
  status: AppointmentStatus;
  appointment_date: Date;
  time: string;
  type: string;
  patient: {
    email: string;
    first_name: string;
    last_name: string;
  };
  doctor: {
    name: string;
  };
};

type AppointmentActionResponse =
  | {
      success: true;
      msg: string;
      appointment: AppointmentWithRelations;
    }
  | {
      error?: unknown;
      success: false;
      msg: string;
    };

export async function appointmentAction(
  id: string | number,
  status: AppointmentStatus,
  reason: string
): Promise<AppointmentActionResponse> {
  try {
    const authCtx = await requireAuth();
    const appointmentId = Number(id);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
      return { success: false, msg: "Invalid appointment ID." };
    }

    if (status === "CHECKED_IN" || status === "NO_SHOW") {
      if (!["admin", "doctor", "nurse"].includes(authCtx.role)) {
        return { success: false, msg: "Forbidden" };
      }
    } else if (status === "IN_CONSULTATION" || status === "COMPLETED") {
      if (!["admin", "doctor"].includes(authCtx.role)) {
        return { success: false, msg: "Forbidden" };
      }
    } else {
      const isStaff = ["admin", "doctor", "nurse", "cashier"].includes(
        authCtx.role
      );

      if (!isStaff) {
        if (authCtx.role !== "patient" || status !== "CANCELLED") {
          return { success: false, msg: "Forbidden" };
        }

        const existing = await db.appointment.findUnique({
          where: { id: appointmentId },
          select: { patient_id: true, status: true },
        });

        if (!existing || existing.patient_id !== authCtx.userId) {
          return { success: false, msg: "Forbidden" };
        }

        if (existing.status !== "PENDING") {
          return {
            success: false,
            msg: "Only pending appointments can be cancelled by the patient.",
          };
        }
      }
    }

    const updatedAppointment = await db.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        reason,
        ...(status === "CHECKED_IN" ? { checked_in_at: new Date() } : {}),
      },
      include: {
        patient: true,
        doctor: true,
      },
    });

    if (
      status === "SCHEDULED" ||
      status === "CANCELLED" ||
      status === "COMPLETED"
    ) {
      try {
        await sendAppointmentEmail(updatedAppointment.patient.email, status, {
          patientName: `${updatedAppointment.patient.first_name} ${updatedAppointment.patient.last_name}`,
          doctorName: updatedAppointment.doctor.name,
          appointmentDate: updatedAppointment.appointment_date,
          appointmentTime: updatedAppointment.time,
          appointmentType: updatedAppointment.type,
          reason: updatedAppointment.reason || undefined,
        });
      } catch (emailError) {
        logServerError("actions.appointment.sendEmail", emailError, { status });
      }
    }

    revalidatePath("/record/appointments");
    revalidatePath(`/record/appointments/${appointmentId}`);
    revalidatePath("/doctor");
    revalidatePath("/nurse");
    revalidatePath("/admin");
    revalidatePath("/patient");

    return {
      success: true,
      msg: `Appointment ${status.toLowerCase()} successfully.`,
      appointment: updatedAppointment,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
    }

    logServerError("actions.appointment.appointmentAction", error, { status });
    return {
      success: false,
      msg: "Failed to update appointment status.",
    };
  }
}

const PRIORITY_SCORE_FLOOR: Record<PriorityLevel, number> = {
  NORMAL: 0,
  URGENT: 60,
  EMERGENCY: 90,
};

export async function overrideAppointmentPriority(input: {
  id: string | number;
  priority_level: PriorityLevel;
  override_reason: string;
}): Promise<
  | { success: true; msg: string; appointment: { id: number; priority_level: PriorityLevel; priority_override: boolean; override_reason: string | null } }
  | { success: false; msg: string; correlationId?: string }
> {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    const parsed = TriageOverrideSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        msg: parsed.error.issues[0]?.message ?? "Invalid override payload.",
      };
    }

    const existing = await db.appointment.findUnique({
      where: { id: parsed.data.id },
      select: { priority_score: true },
    });
    const floor = PRIORITY_SCORE_FLOOR[parsed.data.priority_level];
    const nextScore =
      parsed.data.priority_level === "NORMAL"
        ? Math.min(existing?.priority_score ?? 0, 59)
        : Math.max(existing?.priority_score ?? 0, floor);

    const updated = await db.appointment.update({
      where: { id: parsed.data.id },
      data: {
        priority_level: parsed.data.priority_level,
        priority_score: nextScore,
        priority_override: true,
        override_reason: parsed.data.override_reason,
      },
      select: {
        id: true,
        priority_level: true,
        priority_override: true,
        override_reason: true,
      },
    });

    revalidatePath("/doctor");
    revalidatePath("/nurse");
    revalidatePath("/admin");
    revalidatePath(`/record/appointments/${parsed.data.id}`);

    return {
      success: true,
      msg: `Triage priority updated to ${parsed.data.priority_level}.`,
      appointment: updated,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
    }

    const { correlationId } = logServerError(
      "actions.appointment.overrideAppointmentPriority",
      error
    );
    return {
      success: false,
      msg: "Failed to override triage priority.",
      correlationId,
    };
  }
}

export async function createNewAppointment(data: {
  patient_id: string;
  priority_level?: PriorityLevel;
  priority_score?: number;
  priority_override?: boolean;
  booked_by?: string | null;
  priorityAssessment?: Record<string, unknown>;
  [key: string]: unknown;
}) {
  try {
    await requirePatientOwnershipOrRoles(data.patient_id, [
      "admin",
      "doctor",
      "nurse",
      "cashier",
    ]);

    const validatedData = AppointmentSchema.safeParse(data);
    if (!validatedData.success) {
      return { success: false, msg: "Invalid data" };
    }

    const validated = validatedData.data;
    const appointmentDate = new Date(validated.appointment_date);
    if (Number.isNaN(appointmentDate.getTime())) {
      return { success: false, msg: "Invalid appointment date" };
    }

    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const appointment = await db.$transaction(async (tx) => {
      const conflict = await tx.appointment.findFirst({
        where: {
          doctor_id: validated.doctor_id,
          appointment_date: { gte: startOfDay, lte: endOfDay },
          time: validated.time,
          status: { in: ["PENDING", "SCHEDULED"] },
        },
        select: { id: true },
      });

      if (conflict) {
        return null;
      }

      return tx.appointment.create({
        data: {
          patient_id: data.patient_id,
          doctor_id: validated.doctor_id,
          time: validated.time,
          type: validated.type,
          appointment_date: appointmentDate,
          note: validated.note,
          priority_level: data.priority_level || "NORMAL",
          priority_score: data.priority_score || 0,
          priority_override: data.priority_override || false,
          booked_by: data.booked_by,
          ...(data.priorityAssessment && {
            priorityAssessment: data.priorityAssessment as never,
          }),
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (!appointment) {
      return {
        success: false,
        msg: "This time slot is already booked. Please choose another time.",
      };
    }

    revalidatePath("/record/appointments");
    revalidatePath("/patient");

    return {
      success: true,
      message: "Appointment booked successfully",
      appointment,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        msg: "This time slot is already booked. Please choose another time.",
      };
    }

    logServerError("actions.appointment.createNewAppointment", error);
    return { success: false, msg: "Internal Server Error" };
  }
}

export async function addVitalSigns(
  data: VitalSignsFormData,
  appointmentId: string,
  doctorId: string
) {
  try {
    await requireRole(["admin", "doctor", "nurse"]);

    const parsed = VitalSignsSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, msg: "Invalid vital signs data" };
    }

    const validatedData = parsed.data;

    await db.$transaction(async (tx) => {
      let medId = validatedData.medical_id
        ? Number(validatedData.medical_id)
        : null;

      if (!medId) {
        const medicalRecord = await tx.medicalRecords.create({
          data: {
            patient_id: validatedData.patient_id,
            appointment_id: Number(appointmentId),
            doctor_id: doctorId,
          },
        });
        medId = medicalRecord.id;
      }

      await tx.vitalSigns.create({
        data: {
          ...validatedData,
          medical_id: medId,
        },
      });
    });

    return {
      success: true,
      msg: "Vital signs added successfully",
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
    }

    logServerError("actions.appointment.addVitalSigns", error);
    return { success: false, msg: "Internal Server Error" };
  }
}

export async function reschedulePatientAppointment(input: {
  appointmentId: number;
  appointmentDate: string;
  time: string;
  note?: string;
}) {
  try {
    const { userId, role } = await requireRole(["patient", "admin"]);

    const parsed = RescheduleAppointmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        msg: parsed.error.issues[0]?.message ?? "Invalid reschedule details",
      };
    }

    const { appointmentId, appointmentDate, time, note } = parsed.data;
    const existing = await db.appointment.findUnique({
      where: { id: appointmentId },
      select: { id: true, patient_id: true, doctor_id: true, status: true },
    });

    if (!existing) {
      return { success: false, msg: "Appointment not found" };
    }

    if (role !== "admin" && existing.patient_id !== userId) {
      return { success: false, msg: "Forbidden" };
    }

    if (existing.status !== "PENDING" && existing.status !== "SCHEDULED") {
      return {
        success: false,
        msg: "Only pending or scheduled appointments can be rescheduled",
      };
    }

    const parsedDate = new Date(appointmentDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return { success: false, msg: "Invalid appointment date" };
    }

    const updated = await db.appointment.update({
      where: { id: appointmentId },
      data: {
        appointment_date: parsedDate,
        time,
        note: note ?? undefined,
      },
      select: { id: true, appointment_date: true, time: true, status: true },
    });

    revalidatePath("/patient");
    revalidatePath("/record/appointments");
    return {
      success: true,
      msg: "Appointment rescheduled successfully",
      data: updated,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
    }
    logServerError("actions.appointment.reschedulePatientAppointment", error);
    return { success: false, msg: "Failed to reschedule appointment" };
  }
}
