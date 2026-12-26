import db from "@/lib/db";
import { logServerError } from "@/lib/logger";
import { Prisma } from "@prisma/client";
import { DATA_LIMIT } from "../setting";

export async function getPaymentRecords({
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
    const where: Prisma.PaymentWhereInput =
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
      db.payment.findMany({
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
              phone: true,
           
              
            },
          },
        },
        skip: SKIP,
        take: LIMIT,
        orderBy: { created_at: "desc" },
      }),
      db.payment.count({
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
    logServerError("services.payments.getPaymentRecords", error);
    return { success: false, message: "Internal Server Error", status: 500 };
  }
}

// Add this function to your utils/services/payments.ts file

// Add this function to your utils/services/payments.ts file

interface GetPatientPaymentRecordsProps {
  page: string;
  search: string;
  patientId: string; // The patient's clerk user ID
}

export const getPatientPaymentRecords = async ({ 
  page, 
  search, 
  patientId 
}: GetPatientPaymentRecordsProps) => {
  try {
    const currentPage = parseInt(page) || 1;
    const skip = (currentPage - 1) * DATA_LIMIT;

    const trimmedSearch = search?.trim();
    const tokens = trimmedSearch ? trimmedSearch.split(/\s+/).filter(Boolean) : [];
    const validStatuses = new Set(["PAID", "UNPAID", "PART"]);
    const whereClause: Prisma.PaymentWhereInput = {
      patient_id: patientId,
      AND:
        tokens.length > 0
          ? tokens.map((token) => {
              const upper = token.toUpperCase();
              const orClauses: Prisma.PaymentWhereInput[] = [
                {
                  patient: {
                    first_name: {
                      contains: token,
                      mode: 'insensitive' as const,
                    },
                  },
                },
                {
                  patient: {
                    last_name: {
                      contains: token,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              ];
              if (validStatuses.has(upper)) {
                orClauses.push({
                  status: upper as "PAID" | "UNPAID" | "PART",
                });
              }
              return { OR: orClauses };
            })
          : undefined,
    };

    // Get total count for pagination
    const totalRecords = await db.payment.count({
      where: whereClause,
    });

    // Get the payment records with patient information
    const payments = await db.payment.findMany({
      where: whereClause,
      include: {
        patient: true,
        appointment: true,
      },
      orderBy: {
        bill_date: 'desc', // Show most recent bills first
      },
      skip,
      take: DATA_LIMIT,
    });

    const totalPages = Math.ceil(totalRecords / DATA_LIMIT);

    return {
      data: payments,
      totalPages,
      totalRecords,
      currentPage,
    };
  } catch (error) {
    logServerError("services.payments.getPatientPaymentRecords", error);
    return {
      data: [],
      totalPages: 0,
      totalRecords: 0,
      currentPage: 1,
    };
  }
};