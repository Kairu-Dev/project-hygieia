import db from "@/lib/db";
import { requirePatientOwnershipOrRoles } from "@/lib/auth-guard";
import {
  type LabIndicatorInput,
  type LatestVitalInput,
  parseHeartRateRange,
} from "@/lib/clinical-review";
import { format, startOfDay } from "date-fns";

interface BPPoint {
  label: string;
  systolic: number;
  diastolic: number;
}

interface HeartRatePoint {
  label: string;
  value1: number;
  value2: number;
}

interface SpO2Point {
  label: string;
  spo2: number;
}

export interface VitalSignSeriesResult {
  data: BPPoint[];
  average: string;
  heartRateData: HeartRatePoint[];
  averageHeartRate: string;
  spo2Data: SpO2Point[];
  averageSpO2: string;
}

export interface StructuredLabRow {
  id: number;
  name: string;
  result: string;
  status: string;
  unit: string | null;
  normMin: number | null;
  normMax: number | null;
  urgency: string;
  specimenStatus: string;
  isFlagged: boolean;
  testDate: string;
  notes: string | null;
}

export interface StructuredPrescriptionItem {
  id: number;
  drugName: string;
  dosage: string;
  route: string | null;
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  night: boolean;
  prn: boolean;
  durationDays: number | null;
  instructions: string | null;
  status: string;
  doctorName: string;
}

export interface BodyFindingItem {
  id: string;
  label: string;
  bodyRegion: string;
  coordX?: number;
  coordY?: number;
  coordZ?: number;
  severity: string;
  status: string;
  notes: string | null;
  createdAt: string;
}

export interface DiagnosisSummaryItem {
  id: number;
  icd10Code: string | null;
  status: string;
  symptoms: string;
  diagnosis: string;
  notes: string | null;
  followUpPlan: string | null;
  doctorName: string;
  createdAt: string;
}

export interface PatientInvoiceSummary {
  id: number;
  appointmentId: number;
  billDate: string;
  totalAmount: number;
  amountPaid: number;
  discount: number;
  status: string;
  paymentMethod: string;
  soaNumber: string | null;
}

export interface PatientClinicalOverviewData {
  bpData: BPPoint[];
  averageBP: string;
  heartRateData: HeartRatePoint[];
  averageHeartRate: string;
  spo2Data: SpO2Point[];
  averageSpO2: string;
  latestVital: (LatestVitalInput & { recordedAt: string }) | null;
  labs: LabIndicatorInput[];
  structuredLabs?: StructuredLabRow[];
  structuredPrescriptions?: StructuredPrescriptionItem[];
  bodyFindings?: BodyFindingItem[];
  diagnoses?: DiagnosisSummaryItem[];
  invoices?: PatientInvoiceSummary[];
  prescriptionSources: string[];
  followUpNotes: string[];
  nextAppointment: {
    id: number;
    date: string;
    time: string;
    type: string;
    status: string;
    doctorName: string;
    doctorSpecialization: string;
  } | null;
}

function summarizeVitals(
  records: readonly {
    created_at: Date;
    systolic: number;
    diastolic: number;
    heartRate: string;
    oxygen_saturation?: number | null;
  }[]
): VitalSignSeriesResult {
  if (records.length === 0) {
    return {
      data: [],
      average: "—",
      heartRateData: [],
      averageHeartRate: "—",
      spo2Data: [],
      averageSpO2: "—",
    };
  }

  const data: BPPoint[] = [];
  for (const record of records) {
    if (
      !Number.isFinite(record.systolic) ||
      !Number.isFinite(record.diastolic) ||
      record.systolic <= 0 ||
      record.diastolic <= 0
    ) {
      continue;
    }
    data.push({
      label: format(new Date(record.created_at), "MMM d"),
      systolic: record.systolic,
      diastolic: record.diastolic,
    });
  }

  const heartRateData: HeartRatePoint[] = [];
  for (const record of records) {
    const parsed = parseHeartRateRange(record.heartRate);
    if (!parsed) continue;
    heartRateData.push({
      label: format(new Date(record.created_at), "MMM d"),
      value1: parsed.low,
      value2: parsed.high,
    });
  }

  const spo2Data: SpO2Point[] = [];
  for (const record of records) {
    if (record.oxygen_saturation == null) continue;
    spo2Data.push({
      label: format(new Date(record.created_at), "MMM d"),
      spo2: record.oxygen_saturation,
    });
  }

  const average =
    data.length > 0
      ? `${(
          data.reduce((sum, item) => sum + item.systolic, 0) / data.length
        ).toFixed(1)}/${(
          data.reduce((sum, item) => sum + item.diastolic, 0) / data.length
        ).toFixed(1)} mmHg`
      : "—";

  const averageHeartRate = (() => {
    if (heartRateData.length === 0) return "—";
    const avgLow = (
      heartRateData.reduce((sum, item) => sum + item.value1, 0) /
      heartRateData.length
    ).toFixed(1);
    const avgHigh = (
      heartRateData.reduce((sum, item) => sum + item.value2, 0) /
      heartRateData.length
    ).toFixed(1);
    if (avgLow === avgHigh) {
      const cleaned = avgLow.endsWith(".0") ? avgLow.slice(0, -2) : avgLow;
      return `${cleaned} bpm`;
    }
    return `${avgLow}-${avgHigh} bpm`;
  })();

  const averageSpO2 =
    spo2Data.length > 0
      ? `${(
          spo2Data.reduce((sum, item) => sum + item.spo2, 0) / spo2Data.length
        ).toFixed(1)}%`
      : "—";

  return {
    data,
    average,
    heartRateData,
    averageHeartRate,
    spo2Data,
    averageSpO2,
  };
}

export const getVitalSignData = async (
  id: string
): Promise<VitalSignSeriesResult> => {
  await requirePatientOwnershipOrRoles(id, ["admin", "doctor", "nurse"]);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const data = await db.vitalSigns.findMany({
    where: {
      patient_id: id,
      created_at: {
        gte: sevenDaysAgo,
      },
    },
    select: {
      created_at: true,
      systolic: true,
      diastolic: true,
      heartRate: true,
      oxygen_saturation: true,
      respiratory_rate: true,
      body_temperature: true,
    },
    orderBy: {
      created_at: "asc",
    },
  });

  return summarizeVitals(data);
};

export const getPatientClinicalOverview = async (
  patientId: string
): Promise<PatientClinicalOverviewData> => {
  await requirePatientOwnershipOrRoles(patientId, [
    "admin",
    "doctor",
    "nurse",
  ]);

  const startOfToday = startOfDay(new Date());

  const [
    recentVitalsDesc,
    recentLabs,
    recentRecords,
    upcomingAppointment,
    structuredRxRows,
    bodyFindingRows,
    invoiceRows,
  ] = await Promise.all([
      db.vitalSigns.findMany({
        where: { patient_id: patientId },
        select: {
          created_at: true,
          systolic: true,
          diastolic: true,
          heartRate: true,
          oxygen_saturation: true,
          respiratory_rate: true,
          body_temperature: true,
          weight: true,
          height: true,
        },
        orderBy: { created_at: "desc" },
        take: 14,
      }),
      db.labTest.findMany({
        where: { medical_record: { patient_id: patientId } },
        select: {
          id: true,
          test_date: true,
          result: true,
          status: true,
          notes: true,
          unit: true,
          norm_min: true,
          norm_max: true,
          urgency: true,
          specimen_status: true,
          is_flagged: true,
          services: { select: { service_name: true } },
        },
        orderBy: { test_date: "desc" },
        take: 15,
      }),
      db.medicalRecords.findMany({
        where: { patient_id: patientId },
        select: {
          id: true,
          prescriptions: true,
          treatment_plan: true,
          diagnosis: {
            select: {
              id: true,
              icd10_code: true,
              status: true,
              symptoms: true,
              diagnosis: true,
              notes: true,
              prescribed_medications: true,
              follow_up_plan: true,
              created_at: true,
              doctor: { select: { name: true, specialization: true } },
            },
            orderBy: { created_at: "desc" },
          },
        },
        orderBy: { created_at: "desc" },
        take: 8,
      }),
      db.appointment.findFirst({
        where: {
          patient_id: patientId,
          status: { in: ["PENDING", "SCHEDULED", "CHECKED_IN", "IN_CONSULTATION"] },
          appointment_date: { gte: startOfToday },
        },
        select: {
          id: true,
          appointment_date: true,
          time: true,
          type: true,
          status: true,
          doctor: { select: { name: true, specialization: true } },
        },
        orderBy: { appointment_date: "asc" },
      }),
      db.prescription.findMany({
        where: { patient_id: patientId },
        select: {
          id: true,
          drug_name: true,
          dosage: true,
          route: true,
          morning: true,
          afternoon: true,
          evening: true,
          night: true,
          prn: true,
          duration_days: true,
          instructions: true,
          status: true,
          doctor: { select: { name: true } },
        },
        orderBy: { created_at: "desc" },
        take: 12,
      }),
      db.bodyFinding.findMany({
        where: { patient_id: patientId },
        select: {
          id: true,
          label: true,
          body_region: true,
          severity: true,
          status: true,
          notes: true,
          created_at: true,
        },
        orderBy: { created_at: "desc" },
        take: 20,
      }),
      db.payment.findMany({
        where: { patient_id: patientId },
        select: {
          id: true,
          appointment_id: true,
          bill_date: true,
          total_amount: true,
          amount_paid: true,
          discount: true,
          status: true,
          payment_method: true,
          soa_number: true,
        },
        orderBy: { bill_date: "desc" },
        take: 15,
      }),
    ]);

  const chronologicalVitals = [...recentVitalsDesc].reverse();
  const series = summarizeVitals(chronologicalVitals);
  const newest = recentVitalsDesc[0] ?? null;

  const latestVital = newest
    ? {
        systolic: newest.systolic,
        diastolic: newest.diastolic,
        heartRate: newest.heartRate,
        oxygen_saturation: newest.oxygen_saturation,
        respiratory_rate: newest.respiratory_rate,
        body_temperature: newest.body_temperature,
        weight: newest.weight,
        height: newest.height,
        recordedAt: format(new Date(newest.created_at), "MMM d, yyyy"),
      }
    : null;

  const labs: LabIndicatorInput[] = recentLabs.map((lab) => ({
    id: lab.id,
    name: lab.services?.service_name ?? "Lab Panel",
    result: lab.result ?? "",
    status: lab.status,
    test_date: lab.test_date,
    notes: lab.notes,
  }));

  const structuredLabs: StructuredLabRow[] = recentLabs.map((lab) => ({
    id: lab.id,
    name: lab.services?.service_name ?? "Lab Panel",
    result: lab.result ?? "",
    status: lab.status,
    unit: lab.unit,
    normMin: lab.norm_min,
    normMax: lab.norm_max,
    urgency: lab.urgency,
    specimenStatus: lab.specimen_status,
    isFlagged: lab.is_flagged,
    testDate: format(new Date(lab.test_date), "MMM d, yyyy"),
    notes: lab.notes,
  }));

  const structuredPrescriptions: StructuredPrescriptionItem[] =
    structuredRxRows.map((rx) => ({
      id: rx.id,
      drugName: rx.drug_name,
      dosage: rx.dosage,
      route: rx.route,
      morning: rx.morning,
      afternoon: rx.afternoon,
      evening: rx.evening,
      night: rx.night,
      prn: rx.prn,
      durationDays: rx.duration_days,
      instructions: rx.instructions,
      status: rx.status,
      doctorName: rx.doctor?.name ?? "Attending Physician",
    }));

  const bodyFindings: BodyFindingItem[] = bodyFindingRows.map((bf) => ({
    id: bf.id,
    label: bf.label,
    bodyRegion: bf.body_region,
    severity: bf.severity,
    status: bf.status,
    notes: bf.notes,
    createdAt: format(new Date(bf.created_at), "MMM d, yyyy"),
  }));

  const invoices: PatientInvoiceSummary[] = invoiceRows.map((inv) => ({
    id: inv.id,
    appointmentId: inv.appointment_id,
    billDate: format(new Date(inv.bill_date), "MMM d, yyyy"),
    totalAmount: inv.total_amount,
    amountPaid: inv.amount_paid,
    discount: inv.discount,
    status: inv.status,
    paymentMethod: inv.payment_method,
    soaNumber: inv.soa_number,
  }));

  const prescriptionSources: string[] = [];
  const followUpNotes: string[] = [];
  const diagnoses: DiagnosisSummaryItem[] = [];

  for (const record of recentRecords) {
    if (record.prescriptions?.trim()) {
      prescriptionSources.push(record.prescriptions.trim());
    }
    if (record.treatment_plan?.trim()) {
      followUpNotes.push(record.treatment_plan.trim());
    }
    for (const diag of record.diagnosis) {
      diagnoses.push({
        id: diag.id,
        icd10Code: diag.icd10_code,
        status: diag.status,
        symptoms: diag.symptoms,
        diagnosis: diag.diagnosis,
        notes: diag.notes,
        followUpPlan: diag.follow_up_plan,
        doctorName: diag.doctor?.name ?? "Attending Physician",
        createdAt: format(new Date(diag.created_at), "MMM d, yyyy"),
      });
      if (diag.prescribed_medications?.trim()) {
        prescriptionSources.push(diag.prescribed_medications.trim());
      }
      if (diag.follow_up_plan?.trim()) {
        followUpNotes.push(diag.follow_up_plan.trim());
      }
    }
  }

  const nextAppointment = upcomingAppointment
    ? {
        id: upcomingAppointment.id,
        date: format(new Date(upcomingAppointment.appointment_date), "MMM d, yyyy"),
        time: upcomingAppointment.time,
        type: upcomingAppointment.type,
        status: upcomingAppointment.status,
        doctorName: upcomingAppointment.doctor?.name ?? "Assigned Physician",
        doctorSpecialization: upcomingAppointment.doctor?.specialization ?? "General",
      }
    : null;

  return {
    bpData: series.data,
    averageBP: series.average,
    heartRateData: series.heartRateData,
    averageHeartRate: series.averageHeartRate,
    spo2Data: series.spo2Data,
    averageSpO2: series.averageSpO2,
    latestVital,
    labs,
    structuredLabs,
    structuredPrescriptions,
    bodyFindings,
    diagnoses,
    invoices,
    prescriptionSources,
    followUpNotes: Array.from(new Set(followUpNotes)).slice(0, 4),
    nextAppointment,
  };
};
