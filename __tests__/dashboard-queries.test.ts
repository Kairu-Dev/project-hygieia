import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockDb } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockDb: {
    patient: { count: vi.fn() },
    doctor: { count: vi.fn(), findMany: vi.fn() },
    staff: { count: vi.fn() },
    appointment: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
    },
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
      COMPLETED: 900,
      CANCELLED: 0,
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
});
