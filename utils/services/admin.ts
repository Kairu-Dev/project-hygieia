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
