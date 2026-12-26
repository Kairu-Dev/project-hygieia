import { ReferralStatus, ReferralUrgency } from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  type LucideIcon,
  XCircle,
} from "lucide-react";

export interface ReferralPatientSummary {
  id: string;
  first_name: string;
  last_name: string;
  gender?: string | null;
  img?: string | null;
  colorCode?: string | null;
}

export interface ReferralDoctorSummary {
  id: string;
  name: string;
  specialization?: string | null;
  img?: string | null;
  colorCode?: string | null;
}

export interface ReferralRecord {
  id: number;
  referral_number: string;
  patient_id: string;
  patient: ReferralPatientSummary;
  referring_doctor_id: string;
  referring_doctor: ReferralDoctorSummary;
  referred_to_doctor_id?: string | null;
  referred_to_doctor?: ReferralDoctorSummary | null;
  external_doctor_name?: string | null;
  external_facility?: string | null;
  external_contact?: string | null;
  referral_date?: string | Date | null;
  referred_department: string;
  referral_type: string;
  reason_for_referral: string;
  diagnosis?: string | null;
  symptoms?: string | null;
  clinical_notes?: string | null;
  medical_history?: string | null;
  current_medications?: string | null;
  allergies?: string | null;
  test_results?: string | null;
  follow_up_instructions?: string | null;
  follow_up_date?: string | Date | null;
  insurance_details?: string | null;
  authorization_number?: string | null;
  special_instructions?: string | null;
  receiving_doctor_feedback?: string | null;
  outcome_notes?: string | null;
  status: ReferralStatus;
  urgency: ReferralUrgency;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReferralFilterState {
  search: string;
  status: "ALL" | ReferralStatus;
  urgency: "ALL" | ReferralUrgency;
  department: string;
}

export interface ReferralKpiCounts {
  pending: number;
  urgentOrEmergency: number;
  accepted: number;
  completed: number;
}

export const DEFAULT_REFERRAL_FILTERS: ReferralFilterState = {
  search: "",
  status: "ALL",
  urgency: "ALL",
  department: "ALL",
};

export const REFERRAL_STATUS_META: Record<
  ReferralStatus,
  { label: string; badgeClass: string; icon: LucideIcon }
> = {
  PENDING: {
    label: "Pending",
    badgeClass: "bg-status-warning-subtle text-status-warning-foreground",
    icon: Clock,
  },
  ACCEPTED: {
    label: "Accepted",
    badgeClass: "bg-status-success-subtle text-status-success-foreground",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    badgeClass: "bg-status-danger-subtle text-status-danger-foreground",
    icon: XCircle,
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "bg-status-info-subtle text-status-info-foreground",
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "bg-muted text-muted-foreground",
    icon: XCircle,
  },
};

export const REFERRAL_URGENCY_META: Record<
  ReferralUrgency,
  { label: string; badgeClass: string; icon?: LucideIcon }
> = {
  ROUTINE: {
    label: "Routine",
    badgeClass: "bg-status-info-subtle text-status-info-foreground",
  },
  URGENT: {
    label: "Urgent",
    badgeClass: "bg-status-warning-subtle text-status-warning-foreground",
    icon: AlertTriangle,
  },
  EMERGENCY: {
    label: "Emergency",
    badgeClass: "bg-status-danger-subtle text-status-danger-foreground",
    icon: AlertTriangle,
  },
};

export function computeReferralKpis(
  referrals: readonly ReferralRecord[]
): ReferralKpiCounts {
  return referrals.reduce<ReferralKpiCounts>(
    (acc, item) => {
      if (item.status === ReferralStatus.PENDING) acc.pending += 1;
      if (
        item.urgency === ReferralUrgency.URGENT ||
        item.urgency === ReferralUrgency.EMERGENCY
      ) {
        acc.urgentOrEmergency += 1;
      }
      if (item.status === ReferralStatus.ACCEPTED) acc.accepted += 1;
      if (item.status === ReferralStatus.COMPLETED) acc.completed += 1;
      return acc;
    },
    { pending: 0, urgentOrEmergency: 0, accepted: 0, completed: 0 }
  );
}

export function formatDepartmentName(dept: string): string {
  return dept
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
