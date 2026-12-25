"use server";

import { VitalSignsFormData } from "@/components/dialogs/add-vital-signs";
import {
  isAuthorizationError,
  requirePatientOwnershipOrRoles,
  requireRole,
} from "@/lib/auth-guard";
import db from "@/lib/db";
import { sendAppointmentEmail } from "@/lib/email-service";
import { logServerError } from "@/lib/logger";
import {
  AppointmentSchema,
  ReferralSchema,
  VitalSignsSchema,
} from "@/lib/validation";
import {
  AppointmentStatus,
  PriorityLevel,
  ReferralStatus,
  ReferralUrgency,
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
    await requireRole(["admin", "doctor", "nurse", "cashier"]);

    const updatedAppointment = await db.appointment.update({
      where: { id: Number(id) },
      data: { status, reason },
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

    const appointment = await db.appointment.create({
      data: {
        patient_id: data.patient_id,
        doctor_id: validated.doctor_id,
        time: validated.time,
        type: validated.type,
        appointment_date: new Date(validated.appointment_date),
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

    return {
      success: true,
      message: "Appointment booked successfully",
      appointment,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, msg: error.message };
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

export async function createNewReferral(formData: {
  patient_id: string;
  related_medical_record_id?: string | number;
  [key: string]: unknown;
}) {
  try {
    await requireRole(["admin", "doctor"]);

    const validatedFields = ReferralSchema.safeParse(formData);
    if (!validatedFields.success) {
      return {
        success: false,
        message: "Validation failed",
        errors: validatedFields.error.flatten().fieldErrors,
      };
    }

    const data = validatedFields.data;

    const referral = await db.$transaction(async (tx) => {
      const created = await tx.referral.create({
        data: {
          referral_number: data.referral_number,
          patient: { connect: { id: formData.patient_id } },
          referring_doctor: { connect: { id: data.referring_doctor_id } },
          ...(data.referred_to_doctor_id
            ? { referred_to_doctor: { connect: { id: data.referred_to_doctor_id } } }
            : {}),
          external_doctor_name: data.external_doctor_name,
          external_facility: data.external_facility,
          external_contact: data.external_contact,
          referred_department: data.referred_department,
          referral_type: data.referral_type,
          reason_for_referral: data.reason_for_referral,
          diagnosis: data.diagnosis,
          symptoms: data.symptoms,
          clinical_notes: data.clinical_notes,
          medical_history: data.medical_history,
          current_medications: data.current_medications,
          allergies: data.allergies,
          test_results: data.test_results,
          status: data.status as ReferralStatus,
          urgency: data.urgency as ReferralUrgency,
          priority_level: data.priority_level,
          follow_up_instructions: data.follow_up_instructions,
          follow_up_date: data.follow_up_date
            ? new Date(data.follow_up_date)
            : null,
          insurance_details: data.insurance_details,
          authorization_number: data.authorization_number,
          special_instructions: data.special_instructions,
        },
      });

      if (formData.related_medical_record_id) {
        return tx.referral.update({
          where: { id: created.id },
          data: {
            related_medical_record: {
              connect: { id: Number(formData.related_medical_record_id) },
            },
          },
        });
      }

      return created;
    });

    revalidatePath("/dashboard/patients/[patientId]", "page");
    revalidatePath("/dashboard/referrals");

    return {
      success: true,
      message: "Referral created successfully",
      referral,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, message: error.message };
    }

    logServerError("actions.appointment.createNewReferral", error);
    return {
      success: false,
      message: "Failed to create referral",
    };
  }
}

export async function updateReferralStatus(
  referralId: number,
  status: ReferralStatus,
  feedbackOrNotes?: string
) {
  try {
    await requireRole(["admin", "doctor"]);

    const updatedReferral = await db.referral.update({
      where: { id: referralId },
      data: {
        status,
        ...(status === ReferralStatus.COMPLETED && { completed_at: new Date() }),
        ...(feedbackOrNotes && {
          receiving_doctor_feedback: feedbackOrNotes,
          feedback_date: new Date(),
        }),
      },
    });

    revalidatePath("/dashboard/patients/[patientId]", "page");
    revalidatePath("/dashboard/referrals");

    return {
      success: true,
      message: `Referral status updated to ${status}`,
      referral: updatedReferral,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, message: error.message };
    }

    logServerError("actions.appointment.updateReferralStatus", error, { status });
    return {
      success: false,
      message: "Failed to update referral status",
    };
  }
}
