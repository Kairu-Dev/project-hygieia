import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockTransaction, mockTx, mockDb } = vi.hoisted(() => {
  const mockAuth = vi.fn();
  const mockTransaction = vi.fn();
  const mockTx = {
    patientBills: {
      findUnique: vi.fn(),
      delete: vi.fn(),
      create: vi.fn(),
    },
    payment: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    appointment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    medicalRecords: { create: vi.fn() },
    diagnosis: { create: vi.fn() },
  };
  const mockDb = {
    $transaction: (fn: (tx: typeof mockTx) => unknown) => mockTransaction(fn),
    doctor: { delete: vi.fn() },
    staff: { delete: vi.fn() },
    patient: { delete: vi.fn() },
    payment: { delete: vi.fn(), findMany: vi.fn() },
    services: { delete: vi.fn() },
    auditLog: { delete: vi.fn() },
    rating: { create: vi.fn() },
  };
  return { mockAuth, mockTransaction, mockTx, mockDb };
});

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
  clerkClient: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

import { createReview, deleteDataById } from "@/app/actions/general";
import { addDiagnosis, addNewBill, generateBill } from "@/app/actions/medical";

describe("Server Actions security and transactional integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction.mockImplementation(async (fn) => fn(mockTx));
  });

  it("rejects unauthorized deleteDataById calls", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });

    const res = await deleteDataById("10", "service");
    expect(res.success).toBe(false);
    expect(res.status).toBe(403);
    expect(mockDb.services.delete).not.toHaveBeenCalled();
  });

  it("deletes explicit service entity for admin instead of auditLog", async () => {
    mockAuth.mockResolvedValue({
      userId: "admin_1",
      sessionClaims: { metadata: { role: "admin" } },
    });

    const res = await deleteDataById("7", "service");
    expect(res.success).toBe(true);
    expect(mockDb.services.delete).toHaveBeenCalledWith({ where: { id: 7 } });
    expect(mockDb.auditLog.delete).not.toHaveBeenCalled();
  });

  it("recalculates only the parent payment inside a transaction when deleting a bill", async () => {
    mockAuth.mockResolvedValue({
      userId: "admin_1",
      sessionClaims: { metadata: { role: "admin" } },
    });
    mockTx.patientBills.findUnique.mockResolvedValue({ bill_id: 55 });
    mockTx.payment.findUnique.mockResolvedValue({
      id: 55,
      total_amount: 1000,
      discount: 100,
      amount_paid: 900,
      bills: [{ total_cost: 400 }],
    });

    const res = await deleteDataById("12", "bill");
    expect(res.success).toBe(true);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockDb.payment.findMany).not.toHaveBeenCalled();
    expect(mockTx.payment.update).toHaveBeenCalledWith({
      where: { id: 55 },
      data: {
        total_amount: 400,
        discount: 40,
        amount_paid: 360,
      },
    });
  });

  it("binds createReview patient_id to authenticated session (anti-IDOR)", async () => {
    mockAuth.mockResolvedValue({
      userId: "real_patient",
      sessionClaims: { metadata: { role: "patient" } },
    });

    const res = await createReview({
      patient_id: "spoofed_patient",
      staff_id: "doc_1",
      rating: 5,
      comment: "Great care and very attentive doctor.",
    });

    expect(res.success).toBe(true);
    expect(mockDb.rating.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ patient_id: "real_patient" }),
    });
  });

  it("rejects unauthorized addDiagnosis and generateBill calls", async () => {
    mockAuth.mockResolvedValue({
      userId: "pat_1",
      sessionClaims: { metadata: { role: "patient" } },
    });

    const diagRes = await addDiagnosis(
      {
        patient_id: "pat_1",
        medical_id: "1",
        doctor_id: "doc_1",
        symptoms: "Cough",
        diagnosis: "Cold",
      },
      "1"
    );
    expect(diagRes.success).toBe(false);
    expect(diagRes.status).toBe(403);

    const billRes = await generateBill({
      id: "1",
      bill_date: new Date(),
      discount: "10",
      total_amount: "500",
    });
    expect(billRes.success).toBe(false);
  });

  it("rejects invalid Zod payload in addNewBill and generateBill before touching DB", async () => {
    mockAuth.mockResolvedValue({
      userId: "admin_1",
      sessionClaims: { metadata: { role: "admin" } },
    });

    const badBill = await addNewBill({ service_id: "" });
    expect(badBill.success).toBe(false);
    expect(mockTransaction).not.toHaveBeenCalled();

    const badGen = await generateBill({ id: "" });
    expect(badGen.success).toBe(false);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("executes generateBill payment update and appointment completion atomically", async () => {
    mockAuth.mockResolvedValue({
      userId: "admin_1",
      sessionClaims: { metadata: { role: "admin" } },
    });
    mockTx.payment.update.mockResolvedValue({ appointment_id: 99 });

    const res = await generateBill({
      id: "5",
      bill_date: new Date("2026-01-01"),
      discount: "10",
      total_amount: "1000",
    });

    expect(res.success).toBe(true);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockTx.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 5 },
        data: expect.objectContaining({ discount: 100, total_amount: 1000 }),
      })
    );
    expect(mockTx.appointment.update).toHaveBeenCalledWith({
      where: { id: 99 },
      data: { status: "COMPLETED" },
    });
  });
});
