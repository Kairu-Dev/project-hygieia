import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { Prisma } from "@prisma/client";

export async function getMedicalRecords({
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
    const tokens = trimmedSearch ? trimmedSearch.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.MedicalRecordsWhereInput =
      tokens.length > 0
        ? {
            AND: tokens.map((token) => ({
              OR: [
                {
                  patient: {
                    first_name: { contains: token, mode: "insensitive" },
                  },
                },
                {
                  patient: {
                    last_name: { contains: token, mode: "insensitive" },
                  },
                },
                { patient_id: { contains: token, mode: "insensitive" } },
              ],
            })),
          }
        : {};

    const [data, totalRecords] = await Promise.all([
      db.medicalRecords.findMany({
        where: where,
        include: {
          patient: {
            select: {
              first_name: true,
              last_name: true,
              date_of_birth: true,
              img: true,
              colorCode: true,
              gender: true,
            },
          },

          diagnosis: {
            include: {
              doctor: {
                select: {
                  name: true,
                  specialization: true,
                  img: true,
                  colorCode: true,
                },
              },
            },
          },
          lab_test: true,
        },
        skip: SKIP,
        take: LIMIT,
        orderBy: { created_at: "desc" },
      }),
      db.medicalRecords.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(totalRecords / LIMIT);

    return {
      success: true,
      data,
      totalRecords,
      totalPages,
      currentPage: PAGE_NUMBER,
      status: 200,
    };
  } catch (error) {
    logServerError("services.medicalRecords.getMedicalRecords", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}