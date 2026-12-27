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

export interface PatientClinicalOverviewData {
  bpData: BPPoint[];
  averageBP: string;
  heartRateData: HeartRatePoint[];
  averageHeartRate: string;
  spo2Data: SpO2Point[];
  averageSpO2: string;
  latestVital: (LatestVitalInput & { recordedAt: string }) | null;
  labs: LabIndicatorInput[];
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

  const [recentVitalsDesc, recentLabs, recentRecords, upcomingAppointment] =
    await Promise.all([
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
          services: { select: { service_name: true } },
        },
        orderBy: { test_date: "desc" },
        take: 10,
      }),
      db.medicalRecords.findMany({
        where: { patient_id: patientId },
        select: {
          id: true,
          prescriptions: true,
          treatment_plan: true,
          diagnosis: {
            select: {
              prescribed_medications: true,
              follow_up_plan: true,
              doctor: { select: { name: true, specialization: true } },
            },
            orderBy: { created_at: "desc" },
          },
        },
        orderBy: { created_at: "desc" },
        take: 5,
      }),
      db.appointment.findFirst({
        where: {
          patient_id: patientId,
          status: { in: ["PENDING", "SCHEDULED"] },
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

  const prescriptionSources: string[] = [];
  const followUpNotes: string[] = [];

  for (const record of recentRecords) {
    if (record.prescriptions?.trim()) {
      prescriptionSources.push(record.prescriptions.trim());
    }
    if (record.treatment_plan?.trim()) {
      followUpNotes.push(record.treatment_plan.trim());
    }
    for (const diag of record.diagnosis) {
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
    prescriptionSources,
    followUpNotes: Array.from(new Set(followUpNotes)).slice(0, 4),
    nextAppointment,
  };
};
