import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { auth } from "@clerk/nextjs/server";
import { startOfYear } from "date-fns";
import { daysOfWeek } from "..";
import { processAppointments } from "./patientFetchInfo";

export async function getDoctors() {
  try {
    const data = await db.doctor.findMany();
    return { success: true, data, status: 200 };
  } catch (error) {
    logServerError("services.doctor.getDoctors", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function fetchDoctorsReferrals(department?: string) {
  try {
    return await db.doctor.findMany({
      select: {
        id: true,
        name: true,
        specialization: true,
        department: true,
        availability_status: true,
        img: true,
      },
      where: department
        ? { department, availability_status: "ACTIVE" }
        : { availability_status: "ACTIVE" },
      orderBy: { name: "asc" },
    });
  } catch (error) {
    logServerError("services.doctor.fetchDoctorsReferrals", error);
    throw new Error("Failed to fetch doctors");
  }
}

export async function getDoctorDashboardStatistics() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, message: "Unauthorized", status: 401 };
    }

    const now = new Date();
    const today = daysOfWeek[now.getDay()];
    const yearStart = startOfYear(now);
    const doctorScope = { doctor_id: userId, appointment_date: { lte: now } };

    const [
      totalPatient,
      totalNurses,
      statusGroups,
      currentYearAppointments,
      last5Records,
      doctors,
    ] = await Promise.all([
      db.patient.count(),
      db.staff.count({ where: { role: "NURSE" } }),
      db.appointment.groupBy({
        by: ["status"],
        where: doctorScope,
        _count: { _all: true },
      }),
      db.appointment.findMany({
        where: {
          doctor_id: userId,
          appointment_date: { gte: yearStart, lte: now },
        },
        select: {
          status: true,
          appointment_date: true,
        },
      }),
      db.appointment.findMany({
        where: doctorScope,
        include: {
          patient: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              gender: true,
              date_of_birth: true,
              colorCode: true,
              img: true,
            },
          },
          doctor: {
            select: {
              id: true,
              name: true,
              specialization: true,
              img: true,
              colorCode: true,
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
          colorCode: true,
          img: true,
          working_days: true,
        },
        take: 5,
      }),
    ]);

    const appointmentCounts = {
      PENDING: 0,
      SCHEDULED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    let totalAppointment = 0;

    for (const group of statusGroups) {
      const count = group._count._all;
      if (group.status in appointmentCounts) {
        appointmentCounts[group.status] = count;
      }
      totalAppointment += count;
    }

    const { monthlyData } = await processAppointments(currentYearAppointments);

    return {
      totalNurses,
      totalPatient,
      appointmentCounts,
      last5Records,
      availableDoctors: doctors,
      totalAppointment,
      monthlyData,
    };
  } catch (error) {
    logServerError("services.doctor.getDoctorDashboardStatistics", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getDoctorById(id: string) {
  try {
    const [doctor, totalAppointment] = await Promise.all([
      db.doctor.findUnique({
        where: { id },
        include: {
          working_days: true,
          appointments: {
            include: {
              patient: {
                select: {
                  id: true,
                  first_name: true,
                  last_name: true,
                  gender: true,
                  img: true,
                  colorCode: true,
                },
              },
              doctor: {
                select: {
                  name: true,
                  specialization: true,
                  img: true,
                  colorCode: true,
                },
              },
            },
            orderBy: { appointment_date: "desc" },
            take: 10,
          },
        },
      }),
      db.appointment.count({ where: { doctor_id: id } }),
    ]);

    return { data: doctor, totalAppointment };
  } catch (error) {
    logServerError("services.doctor.getDoctorById", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getRatingById(id: string) {
  try {
    const data = await db.rating.findMany({
      where: { staff_id: id },
      include: {
        patient: { select: { last_name: true, first_name: true } },
      },
    });

    const totalRatings = data.length;
    const sumRatings = data.reduce((sum, el) => sum + el.rating, 0);
    const averageRating = totalRatings > 0 ? sumRatings / totalRatings : 0;
    const formattedRatings = (Math.round(averageRating * 10) / 10).toFixed(1);

    return {
      totalRatings,
      averageRating: formattedRatings,
      ratings: data,
    };
  } catch (error) {
    logServerError("services.doctor.getRatingById", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getAllDoctors({
  page,
  limit,
  search,
}: {
  page: number | string;
  limit?: number | string;
  search?: string;
}) {
  try {
    const PAGE_NUMBER = Number(page) <= 0 ? 1 : Number(page);
    const LIMIT = Number(limit) || 10;
    const SKIP = (PAGE_NUMBER - 1) * LIMIT;

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { specialization: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : undefined;

    const [doctors, totalRecords] = await Promise.all([
      db.doctor.findMany({
        where,
        include: { working_days: true },
        skip: SKIP,
        take: LIMIT,
      }),
      db.doctor.count({ where }),
    ]);

    const totalPages = Math.ceil(totalRecords / LIMIT);

    return {
      success: true,
      data: doctors,
      totalRecords,
      totalPages,
      currentPage: PAGE_NUMBER,
      status: 200,
    };
  } catch (error) {
    logServerError("services.doctor.getAllDoctors", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}
