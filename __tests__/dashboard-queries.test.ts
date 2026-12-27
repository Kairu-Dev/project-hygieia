import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockDb } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockDb: {
    patient: { count: vi.fn(), findUnique: vi.fn() },
    doctor: { count: vi.fn(), findMany: vi.fn() },
    staff: { count: vi.fn() },
    appointment: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
    },
    vitalSigns: { findFirst: vi.fn() },
    medicalRecords: { findFirst: vi.fn() },
    payment: { count: vi.fn() },
  },
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

import { getAdminDashboardStatistics } from "@/utils/services/admin";
import { getDoctorDashboardStatistics } from "@/utils/services/doctor";
import { getPatientDashboardStatistics } from "@/utils/services/patientFetchInfo";

describe("bounded dashboard statistics queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDb.patient.count.mockResolvedValue(42);
    mockDb.doctor.count.mockResolvedValue(8);
    mockDb.staff.count.mockResolvedValue(5);
    mockDb.doctor.findMany.mockResolvedValue([]);
    mockDb.appointment.groupBy.mockResolvedValue([
      { status: "PENDING", _count: { _all: 100 } },
      { status: "COMPLETED", _count: { _all: 900 } },
    ]);
    mockDb.appointment.findMany.mockImplementation(async (args) => {
      if (args?.take === 5) {
        return [{ id: 1, status: "COMPLETED", appointment_date: new Date() }];
      }
      return [{ status: "COMPLETED", appointment_date: new Date() }];
    });
  });

  it("uses groupBy, current-year date bounds, and take: 5 for admin dashboard", async () => {
    const res = await getAdminDashboardStatistics();

    expect(res.success).toBe(true);
    expect(res.totalAppointments).toBe(1000);
    expect(res.appointmentCounts).toEqual({
      PENDING: 100,
      SCHEDULED: 0,
      CHECKED_IN: 0,
      IN_CONSULTATION: 0,
      COMPLETED: 900,
      CANCELLED: 0,
      NO_SHOW: 0,
    });
    expect(mockDb.appointment.groupBy).toHaveBeenCalledWith({
      by: ["status"],
      _count: { _all: true },
    });
    expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: { status: true, appointment_date: true },
        where: expect.objectContaining({
          appointment_date: expect.objectContaining({
            gte: expect.any(Date),
            lte: expect.any(Date),
          }),
        }),
      })
    );
    expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 5,
        orderBy: { appointment_date: "desc" },
      })
    );
  });

  it("uses groupBy, current-year date bounds, and take: 5 scoped to doctorId", async () => {
    mockAuth.mockResolvedValue({ userId: "doc_42" });

    const res = await getDoctorDashboardStatistics();

    expect(res.totalAppointment).toBe(1000);
    expect(mockDb.appointment.groupBy).toHaveBeenCalledWith({
      by: ["status"],
      where: expect.objectContaining({ doctor_id: "doc_42" }),
      _count: { _all: true },
    });
    expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 5,
        where: expect.objectContaining({ doctor_id: "doc_42" }),
      })
    );
  });

  it("fetches latest vitals, active prescriptions, and unpaid billing count in parallel for patient dashboard", async () => {
    mockDb.patient.findUnique.mockResolvedValue({
      id: "pat_7",
      first_name: "Mateo",
      last_name: "Cruz",
      gender: "MALE",
      img: null,
      colorCode: null,
      phone: "09171234567",
      allergies: "Peanuts",
      blood_group: "O+",
    });
    const futureVisit = new Date(Date.now() + 7 * 86_400_000);
    mockDb.appointment.findMany.mockResolvedValue([
      {
        id: 10,
        status: "SCHEDULED",
        appointment_date: futureVisit,
        time: "09:00 AM",
        type: "Follow-up",
        doctor: { id: "d1", name: "Dr. Elena", specialization: "Cardiology" },
      },
    ]);
    mockDb.vitalSigns.findFirst.mockResolvedValue({
      systolic: 122,
      diastolic: 78,
      heartRate: "72-76",
      oxygen_saturation: 98,
      weight: 70,
      height: 175,
      created_at: new Date("2026-04-02T00:00:00Z"),
    });
    mockDb.medicalRecords.findFirst.mockResolvedValue({
      prescriptions: "Metformin 500mg BID",
      treatment_plan: "Low sodium diet",
      diagnosis: [
        {
          prescribed_medications: "Lisinopril 10mg QD",
          follow_up_plan: "Return in 4 weeks",
        },
      ],
    });
    mockDb.payment.count.mockResolvedValue(2);

    const res = await getPatientDashboardStatistics("pat_7");

    expect(res.success).toBe(true);
    expect(res.latestVital?.systolic).toBe(122);
    expect(res.unpaidBillingCount).toBe(2);
    expect(res.activePrescriptions).toEqual([
      "Metformin 500mg BID",
      "Lisinopril 10mg QD",
    ]);
    expect(res.followUpPlan).toBe("Return in 4 weeks");
    expect(res.nextAppointment?.doctorName).toBe("Dr. Elena");
  });
});
