"use server";

import db from "@/lib/db";
import {
  isAuthorizationError,
  requireAuth,
  requirePatientOwnershipOrRoles,
  requireRole,
} from "@/lib/auth-guard";
import { logServerError } from "@/lib/logger";
import { Prisma, ReferralStatus, ReferralUrgency } from "@prisma/client";
import type { ReferralEmailProps } from "@/components/email-template";

type CreateReferralInput = Omit<
  Prisma.ReferralUncheckedCreateInput,
  "follow_up_date"
> & {
  follow_up_date?: string | Date | null;
};

type ReferralNotificationInput = ReferralEmailProps & {
  patientEmail: string;
};

const REFERRAL_LIST_INCLUDE = {
  patient: {
    select: {
      id: true,
      first_name: true,
      last_name: true,
      gender: true,
      img: true,
      colorCode: true,
    },
  },
  referring_doctor: {
    select: {
      id: true,
      name: true,
      specialization: true,
      img: true,
      colorCode: true,
    },
  },
  referred_to_doctor: {
    select: {
      id: true,
      name: true,
      specialization: true,
      img: true,
      colorCode: true,
    },
  },
} as const satisfies Prisma.ReferralInclude;

export type ReferralListRecord = Prisma.ReferralGetPayload<{
  include: typeof REFERRAL_LIST_INCLUDE;
}>;

const ALLOWED_STATUS_TRANSITIONS: Record<ReferralStatus, readonly ReferralStatus[]> = {
  [ReferralStatus.PENDING]: [
    ReferralStatus.ACCEPTED,
    ReferralStatus.REJECTED,
    ReferralStatus.CANCELLED,
  ],
  [ReferralStatus.ACCEPTED]: [
    ReferralStatus.COMPLETED,
    ReferralStatus.CANCELLED,
  ],
  [ReferralStatus.REJECTED]: [],
  [ReferralStatus.COMPLETED]: [],
  [ReferralStatus.CANCELLED]: [],
};

export interface ReferralStatusUpdateNotes {
  receiving_doctor_feedback?: string;
  outcome_notes?: string;
}

export interface ReferralActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  status: number;
  correlationId?: string;
}

function handleActionError<T = never>(
  scope: string,
  error: unknown,
  fallbackMessage: string,
  context?: Record<string, string | number | boolean | null | undefined>
): ReferralActionResult<T> {
  if (isAuthorizationError(error)) {
    return {
      success: false,
      message: error.message,
      status: error.status,
    };
  }
  const { correlationId } = logServerError(scope, error, context);
  return {
    success: false,
    message: fallbackMessage,
    status: 500,
    correlationId,
  };
}

export async function getDepartments(): Promise<
  ReferralActionResult<{ label: string; value: string }[]>
> {
  try {
    await requireAuth();
    const departments = [
      { label: "Cardiology", value: "cardiology" },
      { label: "Neurology", value: "neurology" },
      { label: "Orthopedics", value: "orthopedics" },
      { label: "Pediatrics", value: "pediatrics" },
      { label: "Radiology", value: "radiology" },
      { label: "Oncology", value: "oncology" },
      { label: "Dermatology", value: "dermatology" },
      { label: "General Surgery", value: "general_surgery" },
    ];

    return { success: true, data: departments, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getDepartments",
      error,
      "Failed to fetch departments"
    );
  }
}

export async function getPatientById(
  id: string
): Promise<ReferralActionResult<Awaited<ReturnType<typeof db.patient.findUnique>>>> {
  try {
    if (!id || typeof id !== "string" || id.trim() === "") {
      return {
        success: false as const,
        message: "Invalid patient ID format",
        status: 400,
      };
    }

    await requirePatientOwnershipOrRoles(id.trim(), ["admin", "doctor", "nurse"]);

    const patient = await db.patient.findUnique({
      where: { id: id.trim() },
    });

    if (!patient) {
      return {
        success: false as const,
        message: "Patient not found",
        status: 404,
      };
    }

    return { success: true as const, data: patient, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getPatientById",
      error,
      "Failed to fetch patient data"
    );
  }
}

export async function getDoctorById(
  id: string
): Promise<ReferralActionResult<Awaited<ReturnType<typeof db.doctor.findUnique>>>> {
  try {
    await requireAuth();
    const doctor = await db.doctor.findUnique({
      where: { id },
    });

    if (!doctor) {
      return {
        success: false as const,
        message: "Doctor not found",
        status: 404,
      };
    }

    return { success: true as const, data: doctor, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getDoctorById",
      error,
      "Failed to fetch doctor data"
    );
  }
}

export async function getAllDoctors(): Promise<
  ReferralActionResult<Awaited<ReturnType<typeof db.doctor.findMany>>>
> {
  try {
    await requireAuth();
    const doctors = await db.doctor.findMany();
    return { success: true as const, data: doctors, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getAllDoctors",
      error,
      "Failed to fetch doctors"
    );
  }
}

export async function createReferral(
  referralData: CreateReferralInput
): Promise<ReferralActionResult<Awaited<ReturnType<typeof db.referral.create>>>> {
  try {
    const ctx = await requireRole(["doctor", "admin"]);

    if (
      !referralData.patient_id ||
      !referralData.referring_doctor_id ||
      !referralData.referred_department ||
      !referralData.referral_type ||
      !referralData.reason_for_referral
    ) {
      return {
        success: false as const,
        message: "Missing required fields for referral",
        status: 400,
      };
    }

    if (
      ctx.role !== "admin" &&
      referralData.referring_doctor_id !== ctx.userId
    ) {
      return {
        success: false as const,
        message: "Forbidden",
        status: 403,
      };
    }

    const data: Prisma.ReferralUncheckedCreateInput = {
      referral_number: referralData.referral_number,
      patient_id: referralData.patient_id,
      referring_doctor_id: referralData.referring_doctor_id,
      referred_to_doctor_id: referralData.referred_to_doctor_id,
      referred_department: referralData.referred_department,
      referral_type: referralData.referral_type,
      reason_for_referral: referralData.reason_for_referral,
      status: ReferralStatus.PENDING,
      urgency: referralData.urgency || ReferralUrgency.ROUTINE,
      created_at: new Date(),
      external_doctor_name: referralData.external_doctor_name,
      external_facility: referralData.external_facility,
      external_contact: referralData.external_contact,
      diagnosis: referralData.diagnosis,
      symptoms: referralData.symptoms,
      clinical_notes: referralData.clinical_notes,
      medical_history: referralData.medical_history,
      current_medications: referralData.current_medications,
      allergies: referralData.allergies,
      test_results: referralData.test_results,
      follow_up_instructions: referralData.follow_up_instructions,
      follow_up_date: referralData.follow_up_date
        ? new Date(referralData.follow_up_date)
        : undefined,
      insurance_details: referralData.insurance_details,
      authorization_number: referralData.authorization_number,
      special_instructions: referralData.special_instructions,
    };

    const referral = await db.referral.create({
      data,
    });

    return { success: true as const, data: referral, status: 201 };
  } catch (error) {
    return handleActionError(
      "referrals.createReferral",
      error,
      "Failed to create referral"
    );
  }
}

export async function getPatientReferrals(
  patientId: string
): Promise<ReferralActionResult<ReferralListRecord[]>> {
  try {
    await requirePatientOwnershipOrRoles(patientId, ["admin", "doctor", "nurse"]);

    const referrals = await db.referral.findMany({
      where: { patient_id: patientId },
      include: REFERRAL_LIST_INCLUDE,
      orderBy: { created_at: "desc" },
    });

    return { success: true as const, data: referrals, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getPatientReferrals",
      error,
      "Failed to fetch patient referrals"
    );
  }
}

export async function getDoctorReferrals(
  doctorId: string
): Promise<ReferralActionResult<ReferralListRecord[]>> {
  try {
    const ctx = await requireRole(["doctor", "admin"]);

    if (ctx.role !== "admin" && ctx.userId !== doctorId) {
      return {
        success: false as const,
        message: "Forbidden",
        status: 403,
      };
    }

    const referrals = await db.referral.findMany({
      where: {
        OR: [
          { referring_doctor_id: doctorId },
          { referred_to_doctor_id: doctorId },
        ],
      },
      include: REFERRAL_LIST_INCLUDE,
      orderBy: { created_at: "desc" },
    });

    return { success: true as const, data: referrals, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getDoctorReferrals",
      error,
      "Failed to fetch doctor referrals"
    );
  }
}

export async function updateReferralStatus(
  referralId: string,
  status: ReferralStatus,
  notes?: ReferralStatusUpdateNotes
): Promise<ReferralActionResult<Awaited<ReturnType<typeof db.referral.update>>>> {
  const numericId = Number(referralId);
  try {
    const ctx = await requireRole(["doctor", "admin"]);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return {
        success: false as const,
        message: "Invalid referral ID",
        status: 400,
      };
    }

    const existing = await db.referral.findUnique({
      where: { id: numericId },
      select: {
        id: true,
        status: true,
        referring_doctor_id: true,
        referred_to_doctor_id: true,
      },
    });

    if (!existing) {
      return {
        success: false as const,
        message: "Referral not found",
        status: 404,
      };
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes(status)) {
      return {
        success: false as const,
        message: "Invalid referral status transition",
        status: 400,
      };
    }

    const isAdmin = ctx.role === "admin";
    const isReferringDoctor = existing.referring_doctor_id === ctx.userId;
    const isReceivingDoctor = existing.referred_to_doctor_id === ctx.userId;

    if (status === ReferralStatus.CANCELLED) {
      if (!isAdmin && !isReferringDoctor) {
        return {
          success: false as const,
          message: "Forbidden",
          status: 403,
        };
      }
    } else if (!isAdmin && !isReceivingDoctor) {
      return {
        success: false as const,
        message: "Forbidden",
        status: 403,
      };
    }

    const updateData: Prisma.ReferralUpdateInput = {
      status,
      updated_at: new Date(),
    };

    if (isReceivingDoctor || isAdmin) {
      if (notes?.receiving_doctor_feedback?.trim()) {
        updateData.receiving_doctor_feedback =
          notes.receiving_doctor_feedback.trim();
        updateData.feedback_date = new Date();
      }

      if (notes?.outcome_notes?.trim()) {
        updateData.outcome_notes = notes.outcome_notes.trim();
      }
    }

    if (status === ReferralStatus.COMPLETED) {
      updateData.completed_at = new Date();
    }

    const updatedReferral = await db.referral.update({
      where: { id: numericId },
      data: updateData,
    });

    return { success: true as const, data: updatedReferral, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.updateReferralStatus",
      error,
      "Failed to update referral status",
      { referralId: Number.isFinite(numericId) ? numericId : undefined }
    );
  }
}

export async function getReferralById(
  referralId: string
): Promise<ReferralActionResult<unknown>> {
  const numericId = Number(referralId);
  try {
    const ctx = await requireAuth();

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return {
        success: false as const,
        message: "Invalid referral ID",
        status: 400,
      };
    }

    const referral = await db.referral.findUnique({
      where: { id: numericId },
      include: {
        patient: true,
        referring_doctor: true,
        referred_to_doctor: true,
      },
    });

    if (!referral) {
      return {
        success: false as const,
        message: "Referral not found",
        status: 404,
      };
    }

    const canView =
      ctx.role === "admin" ||
      ctx.userId === referral.referring_doctor_id ||
      ctx.userId === referral.referred_to_doctor_id ||
      ctx.userId === referral.patient_id;

    if (!canView) {
      return {
        success: false as const,
        message: "Forbidden",
        status: 403,
      };
    }

    return { success: true as const, data: referral, status: 200 };
  } catch (error) {
    return handleActionError(
      "referrals.getReferralById",
      error,
      "Failed to fetch referral",
      { referralId: Number.isFinite(numericId) ? numericId : undefined }
    );
  }
}

export async function sendReferralNotification(
  referralData: ReferralNotificationInput
): Promise<ReferralActionResult<null>> {
  try {
    const ctx = await requireRole(["doctor", "admin"]);

    if (!referralData.referralNumber?.trim()) {
      return {
        success: false as const,
        message: "Invalid referral number",
        status: 400,
      };
    }

    const referral = await db.referral.findFirst({
      where: { referral_number: referralData.referralNumber.trim() },
      select: {
        id: true,
        referring_doctor_id: true,
        patient: { select: { email: true } },
      },
    });

    if (!referral) {
      return {
        success: false as const,
        message: "Referral not found",
        status: 404,
      };
    }

    if (ctx.role !== "admin" && referral.referring_doctor_id !== ctx.userId) {
      return {
        success: false as const,
        message: "Forbidden",
        status: 403,
      };
    }

    const recipientEmail = referral.patient?.email?.trim();
    if (!recipientEmail) {
      return {
        success: false as const,
        message: "Patient email not available",
        status: 400,
      };
    }

    const { sendReferralEmail } = await import("@/lib/email-service");

    const emailData = {
      patientName: referralData.patientName,
      referringDoctorName: referralData.referringDoctorName,
      referredDoctorName: referralData.referredDoctorName,
      referredDepartment: referralData.referredDepartment,
      referralType: referralData.referralType,
      urgency: referralData.urgency,
      reasonForReferral: referralData.reasonForReferral,
      referralNumber: referralData.referralNumber,
      appointmentInstructions: referralData.appointmentInstructions,
    };

    const result = await sendReferralEmail(recipientEmail, emailData);
    if (!result.success) {
      throw result.error ?? new Error("Email delivery failed");
    }

    return {
      success: true as const,
      data: null,
      message: "Referral notification sent",
      status: 200,
    };
  } catch (error) {
    return handleActionError(
      "referrals.sendReferralNotification",
      error,
      "Failed to send referral notification"
    );
  }
}
