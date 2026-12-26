// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  appointmentFindMany,
  appointmentCount,
  medicalFindMany,
  medicalCount,
  paymentFindMany,
  paymentCount,
} = vi.hoisted(() => ({
  appointmentFindMany: vi.fn(),
  appointmentCount: vi.fn(),
  medicalFindMany: vi.fn(),
  medicalCount: vi.fn(),
  paymentFindMany: vi.fn(),
  paymentCount: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {
    appointment: {
      findMany: appointmentFindMany,
      count: appointmentCount,
    },
    medicalRecords: {
      findMany: medicalFindMany,
      count: medicalCount,
    },
    payment: {
      findMany: paymentFindMany,
      count: paymentCount,
    },
  },
}));

import { getPatientAppointments } from "@/utils/services/appointment";
import { getMedicalRecords } from "@/utils/services/medical-records";
import { getPatientPaymentRecords, getPaymentRecords } from "@/utils/services/payments";

describe("Full-name search query builders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appointmentFindMany.mockResolvedValue([]);
    appointmentCount.mockResolvedValue(0);
    medicalFindMany.mockResolvedValue([]);
    medicalCount.mockResolvedValue(0);
    paymentFindMany.mockResolvedValue([]);
    paymentCount.mockResolvedValue(0);
  });

  // 07-full-functional-e2e-coverage: multi-word patient names must match across first_name and last_name in appointment search
  it("matches multi-word full names across first_name and last_name in getPatientAppointments", async () => {
    await getPatientAppointments({ page: "1", search: "E2E Patient" });

    const callArg = appointmentFindMany.mock.calls[0]?.[0];
    const whereJson = JSON.stringify(callArg?.where);
    expect(whereJson).toContain('"AND"');
    expect(whereJson).toContain('"E2E"');
    expect(whereJson).toContain('"Patient"');
  });

  // 07-full-functional-e2e-coverage: multi-word patient names must match across first_name and last_name in medical records search
  it("matches multi-word full names across first_name and last_name in getMedicalRecords", async () => {
    await getMedicalRecords({ page: "1", search: "E2E Patient" });

    const callArg = medicalFindMany.mock.calls[0]?.[0];
    const whereJson = JSON.stringify(callArg?.where);
    expect(whereJson).toContain('"AND"');
    expect(whereJson).toContain('"E2E"');
    expect(whereJson).toContain('"Patient"');
  });

  // 07-full-functional-e2e-coverage: multi-word patient names must match in billing search and non-enum searches must not throw on PaymentStatus
  it("matches multi-word names in getPaymentRecords and ignores invalid status enums in getPatientPaymentRecords", async () => {
    await getPaymentRecords({ page: "1", search: "E2E Patient" });
    const billingWhere = JSON.stringify(paymentFindMany.mock.calls[0]?.[0]?.where);
    expect(billingWhere).toContain('"AND"');
    expect(billingWhere).toContain('"E2E"');
    expect(billingWhere).toContain('"Patient"');

    await getPatientPaymentRecords({
      page: "1",
      search: "E2E Patient",
      patientId: "patient_1",
    });
    const patientWhere = JSON.stringify(paymentFindMany.mock.calls[1]?.[0]?.where);
    expect(patientWhere).toContain('"patient_1"');
    expect(patientWhere).not.toContain('"status"');
  });
});
