import db from "@/lib/db";
import { calculateEsoaBreakdown, type EsoaBreakdown, type EsoaDiscountType } from "@/lib/esoa";

export interface CashierBillItem {
  id: number;
  service_id: number;
  service_name: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  service_date: string;
}

export interface CashierTenderItem {
  id: number;
  method: "CASH" | "CARD" | "GCASH" | "MAYA" | "BANK_TRANSFER";
  amount: number;
  reference_no: string | null;
  paid_at: string;
}

export interface CashierInvoiceItem {
  id: number;
  appointment_id: number;
  patient_id: string;
  patient_name: string;
  patient_address: string;
  bill_date: string;
  payment_date: string | null;
  receipt_number: number;
  soa_number: string | null;
  status: "PAID" | "UNPAID" | "PART";
  discount_type: EsoaDiscountType;
  discount: number;
  osca_pwd_id: string | null;
  vat_exempt_amount: number;
  philhealth_amount: number;
  hmo_provider: string | null;
  hmo_loa_number: string | null;
  hmo_covered_amount: number;
  total_amount: number;
  amount_paid: number;
  bills: CashierBillItem[];
  tenders: CashierTenderItem[];
  breakdown: EsoaBreakdown;
}

export interface CashierServiceOption {
  id: number;
  service_name: string;
  price: number;
}

export interface CashierDeskData {
  invoices: CashierInvoiceItem[];
  services: CashierServiceOption[];
  counts: {
    unpaid: number;
    partial: number;
    paid: number;
    total: number;
  };
}

export function mapPaymentToCashierInvoice(row: {
  id: number;
  appointment_id: number;
  patient_id: string;
  bill_date: Date;
  payment_date: Date | null;
  receipt_number: number;
  soa_number: string | null;
  status: string;
  discount_type: string;
  discount: number;
  osca_pwd_id: string | null;
  vat_exempt_amount: number;
  philhealth_amount: number;
  hmo_provider: string | null;
  hmo_loa_number: string | null;
  hmo_covered_amount: number;
  total_amount: number;
  amount_paid: number;
  patient: { first_name: string; last_name: string; address: string };
  bills: {
    id: number;
    service_id: number;
    quantity: number;
    unit_cost: number;
    total_cost: number;
    service_date: Date;
    service: { service_name: string };
  }[];
  tenders: {
    id: number;
    method: string;
    amount: number;
    reference_no: string | null;
    paid_at: Date;
  }[];
}): CashierInvoiceItem {
  const grossFromBills = row.bills.reduce((sum, b) => sum + b.total_cost, 0);
  const grossAmount = row.bills.length > 0 ? grossFromBills : row.total_amount;
  const discountType = (row.discount_type as EsoaDiscountType) || "NONE";
  const breakdown = calculateEsoaBreakdown({
    grossAmount,
    discountType,
    clinicDiscount: discountType === "CLINIC" ? row.discount : 0,
    philhealthAmount: row.philhealth_amount,
    hmoCoveredAmount: row.hmo_covered_amount,
    amountPaid: row.amount_paid,
  });

  return {
    id: row.id,
    appointment_id: row.appointment_id,
    patient_id: row.patient_id,
    patient_name: `${row.patient.first_name} ${row.patient.last_name}`.trim(),
    patient_address: row.patient.address,
    bill_date: row.bill_date.toISOString(),
    payment_date: row.payment_date ? row.payment_date.toISOString() : null,
    receipt_number: row.receipt_number,
    soa_number: row.soa_number,
    status: row.status as "PAID" | "UNPAID" | "PART",
    discount_type: discountType,
    discount: row.discount,
    osca_pwd_id: row.osca_pwd_id,
    vat_exempt_amount: breakdown.vatExemptAmount,
    philhealth_amount: row.philhealth_amount,
    hmo_provider: row.hmo_provider,
    hmo_loa_number: row.hmo_loa_number,
    hmo_covered_amount: row.hmo_covered_amount,
    total_amount: grossAmount,
    amount_paid: row.amount_paid,
    bills: row.bills.map((b) => ({
      id: b.id,
      service_id: b.service_id,
      service_name: b.service.service_name,
      quantity: b.quantity,
      unit_cost: b.unit_cost,
      total_cost: b.total_cost,
      service_date: b.service_date.toISOString(),
    })),
    tenders: row.tenders.map((t) => ({
      id: t.id,
      method: t.method as CashierTenderItem["method"],
      amount: t.amount,
      reference_no: t.reference_no,
      paid_at: t.paid_at.toISOString(),
    })),
    breakdown,
  };
}

export async function getCashierDeskData(): Promise<CashierDeskData> {
  const [payments, services] = await Promise.all([
    db.payment.findMany({
      take: 120,
      orderBy: [{ bill_date: "desc" }],
      include: {
        patient: { select: { first_name: true, last_name: true, address: true } },
        bills: {
          orderBy: { id: "asc" },
          include: { service: { select: { service_name: true } } },
        },
        tenders: { orderBy: { paid_at: "asc" } },
      },
    }),
    db.services.findMany({
      orderBy: { service_name: "asc" },
      select: { id: true, service_name: true, price: true },
    }),
  ]);

  const invoices = payments.map(mapPaymentToCashierInvoice);
  const counts = {
    unpaid: invoices.filter((i) => i.status === "UNPAID").length,
    partial: invoices.filter((i) => i.status === "PART").length,
    paid: invoices.filter((i) => i.status === "PAID").length,
    total: invoices.length,
  };

  return { invoices, services, counts };
}

export async function getPaymentEsoaById(paymentId: number): Promise<CashierInvoiceItem | null> {
  const row = await db.payment.findUnique({
    where: { id: paymentId },
    include: {
      patient: { select: { first_name: true, last_name: true, address: true } },
      bills: {
        orderBy: { id: "asc" },
        include: { service: { select: { service_name: true } } },
      },
      tenders: { orderBy: { paid_at: "asc" } },
    },
  });
  if (!row) return null;
  return mapPaymentToCashierInvoice(row);
}
