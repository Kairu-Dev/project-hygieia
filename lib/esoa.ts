export type EsoaDiscountType = "NONE" | "SENIOR_CITIZEN" | "PWD" | "CLINIC";

export interface EsoaCalculationInput {
  grossAmount: number;
  discountType: EsoaDiscountType;
  clinicDiscount?: number;
  philhealthAmount?: number;
  hmoCoveredAmount?: number;
  amountPaid?: number;
}

export interface EsoaBreakdown {
  grossAmount: number;
  discountType: EsoaDiscountType;
  vatExemptBase: number;
  vatExemptAmount: number;
  statutoryDiscount: number;
  afterDiscount: number;
  philhealthAmount: number;
  hmoCoveredAmount: number;
  netPayable: number;
  amountPaid: number;
  balanceDue: number;
}

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function nonNegative(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return round2(value);
}

export function calculateEsoaBreakdown(input: EsoaCalculationInput): EsoaBreakdown {
  const grossAmount = nonNegative(input.grossAmount);
  const philhealthAmount = nonNegative(input.philhealthAmount);
  const hmoCoveredAmount = nonNegative(input.hmoCoveredAmount);
  const amountPaid = nonNegative(input.amountPaid);

  let vatExemptBase = grossAmount;
  let vatExemptAmount = 0;
  let statutoryDiscount = 0;
  let afterDiscount = grossAmount;

  if (input.discountType === "SENIOR_CITIZEN" || input.discountType === "PWD") {
    vatExemptBase = round2(grossAmount / 1.12);
    vatExemptAmount = round2(grossAmount - vatExemptBase);
    statutoryDiscount = round2(vatExemptBase * 0.2);
    afterDiscount = Math.max(0, round2(vatExemptBase - statutoryDiscount));
  } else if (input.discountType === "CLINIC") {
    const rawClinic = nonNegative(input.clinicDiscount);
    statutoryDiscount = Math.min(grossAmount, rawClinic);
    afterDiscount = Math.max(0, round2(grossAmount - statutoryDiscount));
  }

  const netPayable = Math.max(0, round2(afterDiscount - philhealthAmount - hmoCoveredAmount));
  const balanceDue = Math.max(0, round2(netPayable - amountPaid));

  return {
    grossAmount,
    discountType: input.discountType,
    vatExemptBase,
    vatExemptAmount,
    statutoryDiscount,
    afterDiscount,
    philhealthAmount,
    hmoCoveredAmount,
    netPayable,
    amountPaid,
    balanceDue,
  };
}

export function resolveEsoaPaymentStatus(
  netPayable: number,
  amountPaid: number,
  grossAmount = 0
): "PAID" | "PART" | "UNPAID" {
  const net = round2(Math.max(0, netPayable));
  const paid = round2(Math.max(0, amountPaid));
  if (grossAmount <= 0 && paid <= 0) return "UNPAID";
  if (paid >= net) return "PAID";
  if (paid > 0) return "PART";
  return "UNPAID";
}

export function formatPhpCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function buildSoaNumber(paymentId: number, date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `SOA-${year}${month}${day}-${paymentId}`;
}
