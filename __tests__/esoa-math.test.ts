import { describe, expect, it } from "vitest";
import {
  buildSoaNumber,
  calculateEsoaBreakdown,
  formatPhpCurrency,
  resolveEsoaPaymentStatus,
} from "@/lib/esoa";

describe("calculateEsoaBreakdown", () => {
  it("computes Senior Citizen 20% VAT-exempt discount in statutory RA 9994 order", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 1120,
      discountType: "SENIOR_CITIZEN",
      philhealthAmount: 200,
      hmoCoveredAmount: 100,
      amountPaid: 0,
    });

    expect(result.vatExemptBase).toBe(1000);
    expect(result.vatExemptAmount).toBe(120);
    expect(result.statutoryDiscount).toBe(200);
    expect(result.afterDiscount).toBe(800);
    expect(result.netPayable).toBe(500);
    expect(result.balanceDue).toBe(500);
  });

  it("computes PWD discount identically to SC (RA 10754)", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 2240,
      discountType: "PWD",
      philhealthAmount: 0,
      hmoCoveredAmount: 0,
    });

    expect(result.vatExemptBase).toBe(2000);
    expect(result.vatExemptAmount).toBe(240);
    expect(result.statutoryDiscount).toBe(400);
    expect(result.netPayable).toBe(1600);
  });

  it("ignores clinicDiscount when SC or PWD is selected (mutually exclusive)", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 1120,
      discountType: "SENIOR_CITIZEN",
      clinicDiscount: 500,
    });

    expect(result.statutoryDiscount).toBe(200);
    expect(result.netPayable).toBe(800);
  });

  it("applies clinic discount without VAT exemption", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 1000,
      discountType: "CLINIC",
      clinicDiscount: 150,
    });

    expect(result.vatExemptAmount).toBe(0);
    expect(result.statutoryDiscount).toBe(150);
    expect(result.netPayable).toBe(850);
  });

  it("clamps clinic discount and net payable at zero", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 500,
      discountType: "CLINIC",
      clinicDiscount: 999,
      philhealthAmount: 300,
      hmoCoveredAmount: 400,
      amountPaid: 100,
    });

    expect(result.statutoryDiscount).toBe(500);
    expect(result.netPayable).toBe(0);
    expect(result.balanceDue).toBe(0);
  });

  it("reconciles split tenders accurately against remaining balance", () => {
    const result = calculateEsoaBreakdown({
      grossAmount: 1120,
      discountType: "NONE",
      philhealthAmount: 120,
      amountPaid: 650,
    });

    expect(result.netPayable).toBe(1000);
    expect(result.balanceDue).toBe(350);
  });
});

describe("resolveEsoaPaymentStatus", () => {
  it("returns UNPAID, PART, and PAID transitions accurately", () => {
    expect(resolveEsoaPaymentStatus(0, 0, 0)).toBe("UNPAID");
    expect(resolveEsoaPaymentStatus(1000, 0, 1000)).toBe("UNPAID");
    expect(resolveEsoaPaymentStatus(1000, 400, 1000)).toBe("PART");
    expect(resolveEsoaPaymentStatus(1000, 1000, 1000)).toBe("PAID");
    expect(resolveEsoaPaymentStatus(0, 0, 500)).toBe("PAID");
  });
});

describe("formatPhpCurrency and buildSoaNumber", () => {
  it("formats PHP amounts and builds deterministic SOA numbers", () => {
    expect(formatPhpCurrency(1234.5)).toContain("1,234.50");
    expect(buildSoaNumber(42, new Date("2026-12-27T00:00:00Z"))).toBe("SOA-20261227-42");
  });
});
