import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { endOfYear, startOfYear } from "date-fns";
import { daysOfWeek } from "..";
import { processAppointments } from "./patientFetchInfo";

export async function getAdminDashboardStatistics() {
  try {
    const now = new Date();
    const today = daysOfWeek[now.getDay()];
    const yearStart = startOfYear(now);
    const yearEnd = endOfYear(now);

    const [
      totalPatient,
      totalDoctors,
      statusGroups,
      currentYearAppointments,
      last5Records,
      doctors,
    ] = await Promise.all([
      db.patient.count(),
      db.doctor.count(),
      db.appointment.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      db.appointment.findMany({
        where: {
          appointment_date: {
            gte: yearStart,
            lte: yearEnd,
          },
        },
        select: {
          status: true,
          appointment_date: true,
        },
      }),
      db.appointment.findMany({
        include: {
          patient: {
            select: {
              id: true,
              last_name: true,
              first_name: true,
              img: true,
              colorCode: true,
              gender: true,
              date_of_birth: true,
            },
          },
          doctor: {
            select: {
              name: true,
              img: true,
              colorCode: true,
              specialization: true,
            },
          },
        },
        orderBy: { appointment_date: "desc" },
        take: 5,
      }),
      db.doctor.findMany({
        where: {
          working_days: {
            some: { day: { equals: today, mode: "insensitive" } },
          },
        },
        select: {
          id: true,
          name: true,
          specialization: true,
          img: true,
          colorCode: true,
          working_days: true,
        },
        take: 5,
      }),
    ]);

    const appointmentCounts = {
      PENDING: 0,
      SCHEDULED: 0,
      CHECKED_IN: 0,
      IN_CONSULTATION: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      NO_SHOW: 0,
    };
    let totalAppointments = 0;

    for (const group of statusGroups) {
      const count = group._count._all;
      if (group.status in appointmentCounts) {
        appointmentCounts[group.status] = count;
      }
      totalAppointments += count;
    }

    const { monthlyData } = await processAppointments(currentYearAppointments);

    return {
      success: true,
      totalPatient,
      totalDoctors,
      appointmentCounts,
      availableDoctors: doctors,
      monthlyData,
      last5Records,
      totalAppointments,
      status: 200,
    };
  } catch (error) {
    logServerError("services.admin.getAdminDashboardStatistics", error);
    return { error: true, message: "Something went wrong" };
  }
}

export async function getServices() {
  try {
    const data = await db.services.findMany({
      orderBy: { service_name: "asc" },
    });

    if (!data) {
      return {
        success: false,
        message: "Data not found",
        status: 404,
        data: [],
      };
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    logServerError("services.admin.getServices", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getAdminCommandData() {
  try {
    const today = daysOfWeek[new Date().getDay()];

    const [
      doctors,
      staffMembers,
      activeAppointments,
      unpaidPayments,
      pendingReferrals,
    ] = await Promise.all([
      db.doctor.findMany({
        select: {
          id: true,
          name: true,
          department: true,
          specialization: true,
          availability_status: true,
          img: true,
          colorCode: true,
          working_days: {
            where: { day: { equals: today, mode: "insensitive" } },
            select: { day: true, start_time: true, close_time: true },
          },
        },
        orderBy: { name: "asc" },
      }),
      db.staff.findMany({
        select: {
          id: true,
          name: true,
          role: true,
          department: true,
          status: true,
          img: true,
          colorCode: true,
        },
        orderBy: { name: "asc" },
        take: 40,
      }),
      db.appointment.findMany({
        where: {
          status: {
            in: ["PENDING", "SCHEDULED", "CHECKED_IN", "IN_CONSULTATION"],
          },
        },
        select: {
          id: true,
          doctor_id: true,
          status: true,
          priority_level: true,
          priority_override: true,
          override_reason: true,
          appointment_date: true,
          time: true,
          doctor: { select: { name: true, department: true } },
          patient: { select: { first_name: true, last_name: true } },
        },
        orderBy: [
          { priority_level: "desc" },
          { priority_score: "desc" },
          { appointment_date: "asc" },
        ],
        take: 100,
      }),
      db.payment.count({
        where: { status: { in: ["UNPAID", "PART"] } },
      }),
      db.referral.count({
        where: { status: "PENDING" },
      }),
    ]);

    const deptMap = new Map<
      string,
      {
        department: string;
        doctorsTotal: number;
        doctorsOnDuty: number;
        activeQueue: number;
        emergencyCount: number;
      }
    >();

    for (const doc of doctors) {
      const dept = doc.department || "General Medicine";
      const existing = deptMap.get(dept) ?? {
        department: dept,
        doctorsTotal: 0,
        doctorsOnDuty: 0,
        activeQueue: 0,
        emergencyCount: 0,
      };
      existing.doctorsTotal += 1;
      if (doc.working_days.length > 0) {
        existing.doctorsOnDuty += 1;
      }
      deptMap.set(dept, existing);
    }

    for (const apt of activeAppointments) {
      const dept = apt.doctor?.department || "General Medicine";
      const existing = deptMap.get(dept) ?? {
        department: dept,
        doctorsTotal: 0,
        doctorsOnDuty: 0,
        activeQueue: 0,
        emergencyCount: 0,
      };
      existing.activeQueue += 1;
      if (apt.priority_level === "EMERGENCY") {
        existing.emergencyCount += 1;
      }
      deptMap.set(dept, existing);
    }

    const exceptions = activeAppointments
      .filter(
        (apt) => apt.priority_level === "EMERGENCY" || apt.priority_override
      )
      .slice(0, 6)
      .map((apt) => ({
        id: apt.id,
        patientName: `${apt.patient.first_name} ${apt.patient.last_name}`,
        doctorName: apt.doctor.name,
        department: apt.doctor.department || "General Medicine",
        priorityLevel: apt.priority_level,
        overrideReason: apt.override_reason,
        time: apt.time,
        status: apt.status,
      }));

    return {
      success: true as const,
      departmentLoad: Array.from(deptMap.values()).sort(
        (a, b) => b.activeQueue - a.activeQueue
      ),
      exceptions,
      doctorsOnDuty: doctors.filter((d) => d.working_days.length > 0),
      staffByRole: {
        NURSE: staffMembers.filter((s) => s.role === "NURSE"),
        LAB_TECHNICIAN: staffMembers.filter((s) => s.role === "LAB_TECHNICIAN"),
        CASHIER: staffMembers.filter((s) => s.role === "CASHIER"),
        ADMIN: staffMembers.filter((s) => s.role === "ADMIN"),
      },
      opsCounters: {
        activeQueue: activeAppointments.length,
        emergencyActive: activeAppointments.filter(
          (a) => a.priority_level === "EMERGENCY"
        ).length,
        unpaidPayments,
        pendingReferrals,
      },
    };
  } catch (error) {
    logServerError("services.admin.getAdminCommandData", error);
    return {
      success: false as const,
      departmentLoad: [],
      exceptions: [],
      doctorsOnDuty: [],
      staffByRole: {
        NURSE: [],
        LAB_TECHNICIAN: [],
        CASHIER: [],
        ADMIN: [],
      },
      opsCounters: {
        activeQueue: 0,
        emergencyActive: 0,
        unpaidPayments: 0,
        pendingReferrals: 0,
      },
    };
  }
}
