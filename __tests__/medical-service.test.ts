import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requirePatientOwnershipMock,
  findManyVitals,
  findManyLabs,
  findManyRecords,
  findFirstAppointment,
  findManyPrescriptions,
  findManyBodyFindings,
  findManyPayments,
} = vi.hoisted(() => ({
  requirePatientOwnershipMock: vi.fn(),
  findManyVitals: vi.fn(),
  findManyLabs: vi.fn(),
  findManyRecords: vi.fn(),
  findFirstAppointment: vi.fn(),
  findManyPrescriptions: vi.fn(),
  findManyBodyFindings: vi.fn(),
  findManyPayments: vi.fn(),
}));

vi.mock("@/lib/auth-guard", () => ({
  requirePatientOwnershipOrRoles: requirePatientOwnershipMock,
}));

vi.mock("@/lib/db", () => ({
  default: {
    vitalSigns: { findMany: findManyVitals },
    labTest: { findMany: findManyLabs },
    medicalRecords: { findMany: findManyRecords },
    appointment: { findFirst: findFirstAppointment },
    prescription: { findMany: findManyPrescriptions },
    bodyFinding: { findMany: findManyBodyFindings },
    payment: { findMany: findManyPayments },
  },
}));

import {
  getPatientClinicalOverview,
  getVitalSignData,
} from "@/utils/services/medical";

describe("medical service vitals and clinical overview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findManyPrescriptions.mockResolvedValue([]);
    findManyBodyFindings.mockResolvedValue([]);
    findManyPayments.mockResolvedValue([]);
  });

  it("formats BP in mmHg (never mg/dL) and includes SpO2 series", async () => {
    findManyVitals.mockResolvedValue([
      {
        created_at: new Date("2026-04-01T10:00:00Z"),
        systolic: 120,
        diastolic: 80,
        heartRate: "70-76",
        oxygen_saturation: 98,
        respiratory_rate: 16,
        body_temperature: 36.8,
      },
      {
        created_at: new Date("2026-04-02T10:00:00Z"),
        systolic: 130,
        diastolic: 84,
        heartRate: "78",
        oxygen_saturation: 92,
        respiratory_rate: 18,
        body_temperature: 37.1,
      },
    ]);

    const result = await getVitalSignData("pat_1");
    expect(result.average).toBe("125.0/82.0 mmHg");
    expect(result.average).not.toContain("mg/dL");
    expect(result.averageHeartRate).toBe("74.0-77.0 bpm");
    expect(result.spo2Data).toHaveLength(2);
    expect(result.averageSpO2).toBe("95.0%");
  });

  it("returns em-dash fallbacks with zero NaN when no vitals exist", async () => {
    findManyVitals.mockResolvedValue([]);

    const result = await getVitalSignData("pat_empty");
    expect(result.data).toEqual([]);
    expect(result.heartRateData).toEqual([]);
    expect(result.spo2Data).toEqual([]);
    expect(result.average).toBe("—");
    expect(result.averageHeartRate).toBe("—");
    expect(result.averageSpO2).toBe("—");
  });

  it("fetches clinical overview data in parallel and normalizes labs, prescriptions, and follow-up", async () => {
    findManyVitals.mockResolvedValue([
      {
        created_at: new Date("2026-04-02T10:00:00Z"),
        systolic: 142,
        diastolic: 92,
        heartRate: "88-96",
        oxygen_saturation: 93,
        respiratory_rate: 19,
        body_temperature: 37.0,
        weight: 76,
        height: 172,
      },
    ]);
    findManyLabs.mockResolvedValue([
      {
        id: 11,
        test_date: new Date("2026-04-01T00:00:00Z"),
        result: "High 6.9%",
        status: "ABNORMAL",
        notes: "Recheck in 3 months",
        services: { service_name: "HbA1c" },
      },
    ]);
    findManyRecords.mockResolvedValue([
      {
        id: 21,
        prescriptions: "Metformin 500mg BID",
        treatment_plan: "Low sodium diet",
        diagnosis: [
          {
            id: 1,
            created_at: new Date("2026-04-01T00:00:00Z"),
            prescribed_medications: "Lisinopril 10mg once daily",
            follow_up_plan: "Return in 4 weeks",
            doctor: { name: "Dr. Elena Cruz", specialization: "Cardiology" },
          },
        ],
      },
    ]);
    findFirstAppointment.mockResolvedValue({
      id: 99,
      appointment_date: new Date("2026-04-15T00:00:00Z"),
      time: "09:30 AM",
      type: "Follow-up",
      status: "SCHEDULED",
      doctor: { name: "Dr. Elena Cruz", specialization: "Cardiology" },
    });
    requirePatientOwnershipMock.mockResolvedValue({
      userId: "doc_1",
      role: "doctor",
    });

    const overview = await getPatientClinicalOverview("pat_1");
    expect(requirePatientOwnershipMock).toHaveBeenCalledWith("pat_1", [
      "admin",
      "doctor",
      "nurse",
    ]);
    expect(overview.averageBP).toBe("142.0/92.0 mmHg");
    expect(overview.averageSpO2).toBe("93.0%");
    expect(overview.labs).toHaveLength(1);
    expect(overview.labs[0].name).toBe("HbA1c");
    expect(overview.prescriptionSources).toEqual([
      "Metformin 500mg BID",
      "Lisinopril 10mg once daily",
    ]);
    expect(overview.followUpNotes).toContain("Return in 4 weeks");
    expect(overview.nextAppointment?.doctorName).toBe("Dr. Elena Cruz");
  });

  it("formats equal min/max average heart rate as a single clean bpm value", async () => {
    findManyVitals.mockResolvedValue([
      {
        created_at: new Date("2026-04-01T10:00:00Z"),
        systolic: 120,
        diastolic: 80,
        heartRate: "74",
        oxygen_saturation: 98,
        respiratory_rate: 16,
        body_temperature: 36.8,
      },
    ]);

    const result = await getVitalSignData("pat_single");
    expect(result.averageHeartRate).toBe("74 bpm");
  });
});
