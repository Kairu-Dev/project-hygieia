import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { getMonth, format, startOfDay, startOfYear, endOfMonth } from "date-fns";
import { daysOfWeek } from "..";

type AppointmentStatus =
  | "PENDING"
  | "SCHEDULED"
  | "CHECKED_IN"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

interface Appointment {
  status: AppointmentStatus;
  appointment_date: Date;
}

function isValidStatus(status: string): status is AppointmentStatus {
  return [
    "PENDING",
    "SCHEDULED",
    "CHECKED_IN",
    "IN_CONSULTATION",
    "COMPLETED",
    "CANCELLED",
    "NO_SHOW",
  ].includes(status);
}

const initializeMonthlyData = () => {
  const this_year = new Date().getFullYear();

  const months = Array.from(
    { length: 12 },
    (_, index) => ({
      name: format(new Date(this_year, index), "MMM"),
      appointment: 0,
      completed: 0,
    })
  );
  return months;
};

export const processAppointments = async (appointments: Appointment[]) => {
  const monthlyData = initializeMonthlyData();
  const yearStart = startOfYear(new Date());
  const yearEnd = endOfMonth(new Date(new Date().getFullYear(), 11, 31));

  const appointmentCounts = appointments.reduce<
    Record<AppointmentStatus, number>
  >(
    (acc, appointment) => {
      const status = appointment.status;
      const appointmentDate = appointment?.appointment_date;
      const monthIndex = getMonth(appointmentDate);

      if (appointmentDate >= yearStart && appointmentDate <= yearEnd) {
        if (monthIndex >= 0 && monthIndex < monthlyData.length) {
          monthlyData[monthIndex].appointment += 1;

          if (status === "COMPLETED") {
            monthlyData[monthIndex].completed += 1;
          }
        }
      }

      if (isValidStatus(status)) {
        acc[status] = (acc[status] || 0) + 1;
      }

      return acc;
    },
    {
      PENDING: 0,
      SCHEDULED: 0,
      CHECKED_IN: 0,
      IN_CONSULTATION: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      NO_SHOW: 0,
    }
  );

  return { appointmentCounts, monthlyData };
};

export async function getPatientDashboardStatistics(id: string) {
  try {
    if (!id) {
      return {
        success: false,
        message: "No data found",
        data: null,
      };
    }

    const data = await db.patient.findUnique({
      where: { id },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        gender: true,
        img: true,
        colorCode: true,
        phone: true,
        allergies: true,
        blood_group: true,
        emergency_contact_name: true,
        emergency_contact_number: true,
      },
    });

    if (!data) {
      return { success: false, message: "Patient data not found", status: 200, data: null };
    }

    const today = daysOfWeek[new Date().getDay()];

    const [
      appointments,
      availableDoctor,
      latestVital,
      latestRecord,
      unpaidBillingCount,
    ] = await Promise.all([
      db.appointment.findMany({
        where: { patient_id: data.id },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              img: true,
              specialization: true,
              colorCode: true,
            },
          },
          patient: {
            select: {
              first_name: true,
              last_name: true,
              gender: true,
              date_of_birth: true,
              img: true,
              colorCode: true,
            },
          },
          bookedByStaff: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: { appointment_date: "desc" },
      }),
      db.doctor.findMany({
        select: {
          id: true,
          name: true,
          specialization: true,
          img: true,
          working_days: true,
        },
        where: {
          working_days: {
            some: {
              day: {
                equals: today,
                mode: "insensitive",
              },
            },
          },
        },
        take: 4,
      }),
      db.vitalSigns.findFirst({
        where: { patient_id: data.id },
        select: {
          systolic: true,
          diastolic: true,
          heartRate: true,
          oxygen_saturation: true,
          weight: true,
          height: true,
          created_at: true,
        },
        orderBy: { created_at: "desc" },
      }),
      db.medicalRecords.findFirst({
        where: { patient_id: data.id },
        select: {
          prescriptions: true,
          treatment_plan: true,
          diagnosis: {
            select: {
              prescribed_medications: true,
              follow_up_plan: true,
            },
            orderBy: { created_at: "desc" },
            take: 3,
          },
        },
        orderBy: { created_at: "desc" },
      }),
      db.payment.count({
        where: {
          patient_id: data.id,
          status: { in: ["UNPAID", "PART"] },
        },
      }),
    ]);

    const { appointmentCounts, monthlyData } = await processAppointments(appointments);

    const last5Records = appointments.slice(0, 5);

    const startOfToday = startOfDay(new Date());
    const upcoming = appointments
      .filter(
        (a) =>
          (a.status === "SCHEDULED" || a.status === "PENDING") &&
          new Date(a.appointment_date) >= startOfToday
      )
      .sort(
        (a, b) =>
          new Date(a.appointment_date).getTime() -
          new Date(b.appointment_date).getTime()
      )[0];

    const nextAppointment = upcoming
      ? {
          id: upcoming.id,
          date: format(new Date(upcoming.appointment_date), "MMM d, yyyy"),
          time: upcoming.time,
          type: upcoming.type,
          status: upcoming.status,
          doctorName: upcoming.doctor?.name ?? "Assigned Physician",
          doctorSpecialization: upcoming.doctor?.specialization ?? "General",
        }
      : null;

    const activePrescriptions: string[] = [];
    if (latestRecord?.prescriptions?.trim()) {
      activePrescriptions.push(latestRecord.prescriptions.trim());
    }
    for (const diag of latestRecord?.diagnosis ?? []) {
      if (diag.prescribed_medications?.trim()) {
        activePrescriptions.push(diag.prescribed_medications.trim());
      }
    }

    const followUpPlan =
      latestRecord?.diagnosis?.find((d) => d.follow_up_plan?.trim())
        ?.follow_up_plan?.trim() ??
      latestRecord?.treatment_plan?.trim() ??
      null;

    return {
      success: true,
      data,
      appointmentCounts,
      last5Records,
      totalAppointments: appointments.length,
      monthlyData,
      availableDoctor,
      latestVital,
      activePrescriptions,
      followUpPlan,
      unpaidBillingCount,
      nextAppointment,
      status: 200,
    };
  } catch (error) {
    logServerError("patient.getPatientDashboardStatistics", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getPatientById(id: string) {
  try {
    const patient = await db.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      return {
        success: false,
        message: "Patient data not found",
        status: 200,
        data: null,
      };
    }

    return { success: true, data: patient, status: 200 };
  } catch (error) {
    logServerError("patient.getPatientById", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getPatientFullDataById(id: string) {
  try {
    const patient = await db.patient.findFirst({
      where: {
        OR: [
          {
            id,
          },
          { email: id },
        ],
      },
      include: {
        _count: {
          select: {
            appointments: true,
          },
        },
        appointments: {
          select: {
            appointment_date: true,
          },
          orderBy: {
            appointment_date: "desc",
          },
          take: 1,
        },
      },
    });

    if (!patient) {
      return {
        success: false,
        message: "Patient data not found",
        status: 404,
      };
    }
    const lastVisit = patient.appointments[0]?.appointment_date || null;

    return {
      success: true,
      data: {
        ...patient,
        totalAppointments: patient._count.appointments,
        lastVisit,
      },
      status: 200,
    };
  } catch (error) {
    logServerError("patient.getPatientFullDataById", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

export async function getAllPatients({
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

    const trimmedSearch = search?.trim();
    const where = trimmedSearch
      ? {
          OR: [
            { first_name: { contains: trimmedSearch, mode: "insensitive" as const } },
            { last_name: { contains: trimmedSearch, mode: "insensitive" as const } },
            { phone: { contains: trimmedSearch, mode: "insensitive" as const } },
            { email: { contains: trimmedSearch, mode: "insensitive" as const } },
          ],
        }
      : undefined;

    const [patients, totalRecords] = await Promise.all([
      db.patient.findMany({
        where,
        include: {
          appointments: {
            select: {
              medical: {
                select: { created_at: true, treatment_plan: true },
                orderBy: { created_at: "desc" },
                take: 1,
              },
            },
            orderBy: { appointment_date: "desc" },
            take: 1,
          },
        },
        skip: SKIP,
        take: LIMIT,
        orderBy: { first_name: "asc" },
      }),
      db.patient.count({ where }),
    ]);

    const totalPages = Math.ceil(totalRecords / LIMIT);

    return {
      success: true,
      data: patients,
      totalRecords,
      totalPages,
      currentPage: PAGE_NUMBER,
      status: 200,
    };
  } catch (error) {
    logServerError("patient.getAllPatients", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}


