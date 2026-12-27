"use server";

import { revalidatePath } from "next/cache";
import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import {
  buildShareExpiry,
  generateSharePin,
  generateShareToken,
  hashSharePin,
  isShareExpired,
  verifySharePin,
} from "@/lib/referral-share";

const PIN_ATTEMPTS = new Map<string, { count: number; resetAt: number }>();
const MAX_PIN_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

function checkPinRateLimit(token: string): boolean {
  const now = Date.now();
  const entry = PIN_ATTEMPTS.get(token);
  if (!entry || entry.resetAt <= now) {
    PIN_ATTEMPTS.set(token, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_PIN_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

export async function updateReferralPinsAndConsent(input: {
  referralId: number;
  pinnedLabIds?: number[];
  pinnedFindingIds?: string[];
  patientConsent: boolean;
}) {
  try {
    const ctx = await requireRole(["doctor", "admin"]);
    const referral = await db.referral.findUnique({
      where: { id: input.referralId },
      select: {
        id: true,
        patient_id: true,
        referring_doctor_id: true,
        referred_to_doctor_id: true,
      },
    });
    if (!referral) {
      return { success: false, error: "Referral not found", status: 404 };
    }
    if (
      ctx.role !== "admin" &&
      referral.referring_doctor_id !== ctx.userId &&
      referral.referred_to_doctor_id !== ctx.userId
    ) {
      return { success: false, error: "Forbidden", status: 403 };
    }

    let validLabIds: number[] | undefined;
    if (input.pinnedLabIds !== undefined) {
      const candidateLabIds = [
        ...new Set(input.pinnedLabIds.filter((id) => Number.isInteger(id) && id > 0)),
      ];
      validLabIds =
        candidateLabIds.length > 0
          ? (
              await db.labTest.findMany({
                where: {
                  id: { in: candidateLabIds },
                  medical_record: { patient_id: referral.patient_id },
                },
                select: { id: true },
              })
            ).map((l) => l.id)
          : [];
    }

    let validFindingIds: string[] | undefined;
    if (input.pinnedFindingIds !== undefined) {
      const candidateFindingIds = [...new Set(input.pinnedFindingIds.filter(Boolean))];
      validFindingIds =
        candidateFindingIds.length > 0
          ? (
              await db.bodyFinding.findMany({
                where: {
                  id: { in: candidateFindingIds },
                  patient_id: referral.patient_id,
                },
                select: { id: true },
              })
            ).map((f) => f.id)
          : [];
    }

    const updated = await db.referral.update({
      where: { id: input.referralId },
      data: {
        ...(validLabIds !== undefined ? { pinned_lab_ids: validLabIds } : {}),
        ...(validFindingIds !== undefined ? { pinned_finding_ids: validFindingIds } : {}),
        patient_consent_at: input.patientConsent ? new Date() : null,
      },
      select: {
        id: true,
        pinned_lab_ids: true,
        pinned_finding_ids: true,
        patient_consent_at: true,
      },
    });

    revalidatePath("/doctor/referrals");
    return { success: true, data: updated, status: 200 };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.referralShare.updateReferralPinsAndConsent", error);
    return { success: false, error: "Failed to update referral pins", status: 500 };
  }
}

export async function generateReferralShareLink(
  referralId: number,
  expiresInHours = 72
) {
  try {
    const ctx = await requireRole(["doctor", "admin"]);
    const referral = await db.referral.findUnique({
      where: { id: referralId },
      select: {
        id: true,
        referring_doctor_id: true,
        referred_to_doctor_id: true,
        patient_consent_at: true,
      },
    });

    if (!referral) {
      return { success: false, error: "Referral not found", status: 404 };
    }
    if (
      ctx.role !== "admin" &&
      referral.referring_doctor_id !== ctx.userId &&
      referral.referred_to_doctor_id !== ctx.userId
    ) {
      return { success: false, error: "Forbidden", status: 403 };
    }
    if (!referral.patient_consent_at) {
      return {
        success: false,
        error: "Patient RA 10173 consent is required before generating a share link",
        status: 400,
      };
    }

    const token = generateShareToken();
    const pin = generateSharePin();
    const pinHash = hashSharePin(pin);
    const expiresAt = buildShareExpiry(expiresInHours);

    await db.referral.update({
      where: { id: referralId },
      data: {
        share_token: token,
        share_pin_hash: pinHash,
        share_expires_at: expiresAt,
      },
    });

    revalidatePath("/doctor/referrals");
    return {
      success: true,
      data: {
        token,
        pin,
        expiresAt: expiresAt.toISOString(),
        sharePath: `/referral/share/${token}`,
      },
      status: 200,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.referralShare.generateReferralShareLink", error);
    return { success: false, error: "Failed to generate share link", status: 500 };
  }
}

export async function revokeReferralShareLink(referralId: number) {
  try {
    const ctx = await requireRole(["doctor", "admin"]);
    const referral = await db.referral.findUnique({
      where: { id: referralId },
      select: { id: true, referring_doctor_id: true, referred_to_doctor_id: true },
    });
    if (!referral) {
      return { success: false, error: "Referral not found", status: 404 };
    }
    if (
      ctx.role !== "admin" &&
      referral.referring_doctor_id !== ctx.userId &&
      referral.referred_to_doctor_id !== ctx.userId
    ) {
      return { success: false, error: "Forbidden", status: 403 };
    }

    await db.referral.update({
      where: { id: referralId },
      data: {
        share_token: null,
        share_pin_hash: null,
        share_expires_at: null,
      },
    });

    revalidatePath("/doctor/referrals");
    return { success: true, message: "Share link revoked", status: 200 };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message, status: error.status };
    }
    logServerError("actions.referralShare.revokeReferralShareLink", error);
    return { success: false, error: "Failed to revoke share link", status: 500 };
  }
}

export async function verifyReferralShareAccess(input: {
  token: string;
  pin: string;
}) {
  const genericError = {
    success: false as const,
    error: "Invalid or expired referral link",
    status: 403,
  };

  try {
    const token = input.token?.trim();
    const pin = input.pin?.trim();
    if (!token || !pin || !/^\d{6}$/.test(pin)) {
      return genericError;
    }

    if (!checkPinRateLimit(token)) {
      return {
        success: false as const,
        error: "Too many verification attempts. Try again later.",
        status: 429,
      };
    }

    const referral = await db.referral.findUnique({
      where: { share_token: token },
      select: {
        patient_id: true,
        referral_number: true,
        referred_department: true,
        referral_type: true,
        reason_for_referral: true,
        diagnosis: true,
        allergies: true,
        current_medications: true,
        clinical_notes: true,
        urgency: true,
        referral_date: true,
        share_pin_hash: true,
        share_expires_at: true,
        patient_consent_at: true,
        pinned_lab_ids: true,
        pinned_finding_ids: true,
        referring_doctor: { select: { name: true, specialization: true } },
        patient: { select: { first_name: true, last_name: true, gender: true, date_of_birth: true } },
      },
    });

    if (
      !referral ||
      !referral.patient_consent_at ||
      isShareExpired(referral.share_expires_at) ||
      !verifySharePin(pin, referral.share_pin_hash)
    ) {
      return genericError;
    }

    PIN_ATTEMPTS.delete(token);

    const [pinnedLabs, pinnedFindings] = await Promise.all([
      referral.pinned_lab_ids.length > 0
        ? db.labTest.findMany({
            where: {
              id: { in: referral.pinned_lab_ids },
              medical_record: { patient_id: referral.patient_id },
            },
            select: {
              id: true,
              result: true,
              unit: true,
              norm_min: true,
              norm_max: true,
              is_flagged: true,
              test_date: true,
              services: { select: { service_name: true } },
            },
          })
        : Promise.resolve([]),
      referral.pinned_finding_ids.length > 0
        ? db.bodyFinding.findMany({
            where: {
              id: { in: referral.pinned_finding_ids },
              patient_id: referral.patient_id,
            },
            select: {
              id: true,
              label: true,
              body_region: true,
              severity: true,
              status: true,
              notes: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const initial = referral.patient.last_name?.[0] ? `${referral.patient.last_name[0]}.` : "";
    const age = Math.max(
      0,
      Math.floor(
        (Date.now() - referral.patient.date_of_birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
      )
    );

    return {
      success: true as const,
      data: {
        referralNumber: referral.referral_number,
        department: referral.referred_department,
        referralType: referral.referral_type,
        urgency: referral.urgency,
        referralDate: referral.referral_date.toISOString(),
        referringDoctor: referral.referring_doctor,
        patientSummary: {
          displayName: `${referral.patient.first_name} ${initial}`.trim(),
          gender: referral.patient.gender,
          age,
        },
        reasonForReferral: referral.reason_for_referral,
        diagnosis: referral.diagnosis,
        allergies: referral.allergies,
        currentMedications: referral.current_medications,
        clinicalNotes: referral.clinical_notes,
        consentRecordedAt: referral.patient_consent_at.toISOString(),
        pinnedLabs: pinnedLabs.map((l) => ({
          id: l.id,
          name: l.services.service_name,
          result: l.result,
          unit: l.unit,
          normMin: l.norm_min,
          normMax: l.norm_max,
          isFlagged: l.is_flagged,
          testDate: l.test_date.toISOString(),
        })),
        pinnedFindings: pinnedFindings.map((f) => ({
          id: f.id,
          label: f.label,
          bodyRegion: f.body_region,
          severity: f.severity,
          status: f.status,
          notes: f.notes,
        })),
      },
      status: 200,
    };
  } catch (error) {
    logServerError("actions.referralShare.verifyReferralShareAccess", error);
    return genericError;
  }
}
