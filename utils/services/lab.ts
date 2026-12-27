import db from "@/lib/db";
import { evaluateLabOutOfRange, sortLabQueueItems } from "@/lib/lab-utils";

export { evaluateLabOutOfRange, sortLabQueueItems };

export type LabUrgencyLevel = "STAT" | "URGENT" | "ROUTINE";
export type LabSpecimenStatus =
  | "PENDING_COLLECTION"
  | "COLLECTED"
  | "PROCESSING"
  | "VERIFIED";

export interface LabQueueItem {
  id: number;
  record_id: number;
  service_name: string;
  test_date: string;
  created_at: string;
  status: string;
  specimen_status: string;
  urgency: LabUrgencyLevel;
  result: string | null;
  unit: string | null;
  norm_min: number | null;
  norm_max: number | null;
  is_flagged: boolean;
  notes: string | null;
  verified_at: string | null;
  verified_by_name: string | null;
  patient_id: string;
  patient_name: string;
  patient_gender: string;
  patient_dob: string;
  appointment_id: number;
  ordered_by_id: string | null;
}

export interface LabQueueSummary {
  items: LabQueueItem[];
  counts: {
    pending: number;
    inProgress: number;
    verified: number;
    flagged: number;
    total: number;
  };
}

export async function getLabQueueData(): Promise<LabQueueSummary> {
  const rows = await db.labTest.findMany({
    take: 150,
    orderBy: [{ created_at: "asc" }],
    include: {
      services: { select: { service_name: true } },
      verified_by: { select: { name: true } },
      medical_record: {
        select: {
          appointment_id: true,
          patient: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              gender: true,
              date_of_birth: true,
            },
          },
        },
      },
    },
  });

  const mapped: LabQueueItem[] = rows.map((row) => ({
    id: row.id,
    record_id: row.record_id,
    service_name: row.services.service_name,
    test_date: row.test_date.toISOString(),
    created_at: row.created_at.toISOString(),
    status: row.status,
    specimen_status: row.specimen_status,
    urgency: (row.urgency as LabUrgencyLevel) ?? "ROUTINE",
    result: row.result,
    unit: row.unit,
    norm_min: row.norm_min,
    norm_max: row.norm_max,
    is_flagged: row.is_flagged,
    notes: row.notes,
    verified_at: row.verified_at ? row.verified_at.toISOString() : null,
    verified_by_name: row.verified_by?.name ?? null,
    patient_id: row.medical_record.patient.id,
    patient_name: `${row.medical_record.patient.first_name} ${row.medical_record.patient.last_name}`.trim(),
    patient_gender: row.medical_record.patient.gender,
    patient_dob: row.medical_record.patient.date_of_birth.toISOString(),
    appointment_id: row.medical_record.appointment_id,
    ordered_by_id: row.ordered_by_id,
  }));

  const sorted = sortLabQueueItems(mapped);

  const counts = {
    pending: 0,
    inProgress: 0,
    verified: 0,
    flagged: 0,
    total: sorted.length,
  };

  for (const item of sorted) {
    if (item.specimen_status === "VERIFIED" || item.status.toUpperCase() === "COMPLETED") {
      counts.verified += 1;
    } else if (item.specimen_status === "COLLECTED" || item.specimen_status === "PROCESSING") {
      counts.inProgress += 1;
    } else {
      counts.pending += 1;
    }
    if (item.is_flagged) {
      counts.flagged += 1;
    }
  }

  return { items: sorted, counts };
}
