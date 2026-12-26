import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const { mockCheckRole, mockGetRole, mockAuth, mockCurrentUser, mockGetPatientPaymentRecords, mockDb } = vi.hoisted(() => ({
  mockCheckRole: vi.fn(),
  mockGetRole: vi.fn(),
  mockAuth: vi.fn(),
  mockCurrentUser: vi.fn(),
  mockGetPatientPaymentRecords: vi.fn(),
  mockDb: {
    medicalRecords: { findFirst: vi.fn() },
    payment: { findFirst: vi.fn() },
    services: { findMany: vi.fn() },
  },
}));

vi.mock("@/utils/roles", () => ({
  checkRole: (...args: unknown[]) => mockCheckRole(...args),
  getRole: () => mockGetRole(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
  currentUser: () => mockCurrentUser(),
}));

vi.mock("@/utils/services/payments", () => ({
  getPatientPaymentRecords: (...args: unknown[]) => mockGetPatientPaymentRecords(...args),
}));

vi.mock("@/components/billing-actions", () => ({
  default: ({ payment }: { payment: { id: number } }) => (
    <button type="button" data-payment-id={payment.id}>
      Pay Online
    </button>
  ),
}));

vi.mock("@/lib/db", () => ({
  default: mockDb,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("payment_id=123"),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/record/billing/patient",
  redirect: vi.fn(),
}));

vi.mock("@/utils/services/admin", () => ({
  getServices: async () => ({
    data: [{ id: 1, service_name: "CBC", price: 500, description: "Blood count" }],
  }),
}));

vi.mock("@/components/dialogs/add-diagnosis", () => ({
  AddDiagnosis: () => <button type="button">Add Diagnosis</button>,
}));

vi.mock("@/components/dialogs/add-services", () => ({
  AddService: () => <button type="button">Add Service</button>,
}));

vi.mock("@/components/dialogs/add-bills", () => ({
  AddBills: () => <button type="button">Add Bills</button>,
}));

vi.mock("@/components/appointment/generate-final-bills", () => ({
  GenerateFinalBills: () => <button type="button">Generate Bill</button>,
}));

vi.mock("@/components/action-dialog-admin", () => ({
  ActionDialog: ({ deleteType }: { deleteType?: string }) => (
    <button type="button" data-delete-type={deleteType}>
      Delete
    </button>
  ),
}));

vi.mock("@/components/keyword-management", () => ({
  KeywordManagement: () => <div data-testid="keyword-management" />,
}));

import SystemSettingPage from "@/app/(protected)/system-settings/page";
import PatientBillingPage from "@/app/(protected)/record/billing/patient/page";
import PaymentSuccessPage from "@/app/(protected)/payment/success/page";
import PaymentFailedPage from "@/app/(protected)/payment/failed/page";
import { DiagnosisContainer } from "@/components/appointment/diagnosis-container";
import { BillsContainer } from "@/components/appointment/bills-container";
import { ServiceSettings } from "@/components/settings/services-settings";

describe("System settings role-gating and payment outcomes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ userId: "user_1" });
    mockGetRole.mockResolvedValue("admin");
    mockCurrentUser.mockResolvedValue({ id: "pat_1" });
    mockDb.medicalRecords.findFirst.mockResolvedValue(null);
    mockDb.payment.findFirst.mockResolvedValue({
      id: 1,
      patient_id: "pat_1",
      status: "UNPAID",
      total_amount: 500,
      discount: 0,
      amount_paid: 0,
      patient: {
        id: "pat_1",
        first_name: "Juan",
        last_name: "Dela Cruz",
        phone: "09171234567",
        email: "juan@hygieia.test",
      },
      bills: [
        {
          id: 10,
          service_date: new Date("2026-01-01"),
          quantity: 1,
          unit_cost: 500,
          total_cost: 500,
          service: { id: 1, service_name: "CBC" },
        },
      ],
    });
    mockDb.services.findMany.mockResolvedValue([]);
  });

  it("denies access to unauthorized roles (Patient/Nurse)", async () => {
    mockCheckRole.mockResolvedValue(false);
    render(await SystemSettingPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Service" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("keyword-management")).not.toBeInTheDocument();
  });

  it("allows Doctor to access keywords only", async () => {
    mockCheckRole.mockImplementation(async (role: string) => role === "DOCTOR");
    render(await SystemSettingPage({ searchParams: Promise.resolve({ cat: "services" }) }));
    expect(screen.getByTestId("keyword-management")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Service" })).not.toBeInTheDocument();
  });

  it("allows Admin to access services settings with explicit service deleteType", async () => {
    mockCheckRole.mockImplementation(async (role: string) => role === "ADMIN");
    render(await ServiceSettings());
    expect(screen.getByRole("button", { name: "Add Service" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute(
      "data-delete-type",
      "service"
    );
  });

  it("hides AddService from non-admin users in ServiceSettings", async () => {
    mockCheckRole.mockResolvedValue(false);
    render(await ServiceSettings());
    expect(screen.queryByRole("button", { name: "Add Service" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("hides AddDiagnosis from patient in empty state and shows it to nurse", async () => {
    mockCheckRole.mockImplementation(async (role: string) => role === "PATIENT");
    const { unmount } = render(
      await DiagnosisContainer({ patientId: "p1", doctorId: "d1", id: "1" })
    );
    expect(screen.queryByRole("button", { name: "Add Diagnosis" })).not.toBeInTheDocument();
    unmount();

    mockCheckRole.mockImplementation(async (role: string) => role === "NURSE");
    render(await DiagnosisContainer({ patientId: "p1", doctorId: "d1", id: "1" }));
    expect(screen.getByRole("button", { name: "Add Diagnosis" })).toBeInTheDocument();
  });

  it("allows Cashier to add and generate bills while restricting bill deletion to Admin", async () => {
    mockGetRole.mockResolvedValue("doctor");
    mockCheckRole.mockImplementation(async (role: string) => role === "DOCTOR");
    const doctorView = render(await BillsContainer({ id: "1" }));
    expect(screen.queryByRole("button", { name: "Add Bills" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Generate Bill" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pay Online" })).not.toBeInTheDocument();
    doctorView.unmount();

    mockGetRole.mockResolvedValue("cashier");
    mockCheckRole.mockImplementation(async (role: string) => role === "CASHIER");
    const cashierView = render(await BillsContainer({ id: "1" }));
    expect(screen.getByRole("button", { name: "Add Bills" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Bill" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay Online" })).toBeInTheDocument();
    cashierView.unmount();

    mockGetRole.mockResolvedValue("admin");
    mockCheckRole.mockImplementation(async (role: string) => role === "ADMIN");
    render(await BillsContainer({ id: "1" }));
    expect(screen.getByRole("button", { name: "Add Bills" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Bill" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute(
      "data-delete-type",
      "bill"
    );
    expect(screen.getByRole("button", { name: "Pay Online" })).toBeInTheDocument();
  });

  it("shows Pay Online to the owning patient without staff controls and Pay Now on unpaid patient billing rows", async () => {
    mockAuth.mockResolvedValue({ userId: "pat_1" });
    mockGetRole.mockResolvedValue("patient");
    mockCheckRole.mockImplementation(async (role: string) => role === "PATIENT");
    const ownerView = render(await BillsContainer({ id: "1" }));
    expect(screen.getByRole("button", { name: "Pay Online" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Bills" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Generate Bill" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    ownerView.unmount();

    mockAuth.mockResolvedValue({ userId: "pat_other" });
    const otherView = render(await BillsContainer({ id: "1" }));
    expect(screen.queryByRole("button", { name: "Pay Online" })).not.toBeInTheDocument();
    otherView.unmount();

    mockGetPatientPaymentRecords.mockResolvedValue({
      data: [
        {
          id: 21,
          appointment_id: 101,
          bill_date: new Date("2026-12-01"),
          total_amount: 1000,
          discount: 0,
          amount_paid: 200,
          status: "PART",
          patient: { id: "pat_1" },
        },
        {
          id: 22,
          appointment_id: 102,
          bill_date: new Date("2026-12-02"),
          total_amount: 500,
          discount: 0,
          amount_paid: 500,
          status: "PAID",
          patient: { id: "pat_1" },
        },
      ],
      totalPages: 1,
      totalRecords: 2,
      currentPage: 1,
    });
    render(await PatientBillingPage({ searchParams: Promise.resolve({}) }));
    const payLinks = screen.getAllByRole("link", { name: "Pay Now" });
    expect(payLinks).toHaveLength(1);
    expect(payLinks[0]).toHaveAttribute("href", "/record/payments/21");
  });

  it("renders PaymentSuccessPage and PaymentFailedPage with back link", async () => {
    render(<PaymentSuccessPage />);
    expect(await screen.findByText("Payment Successful")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to dashboard/i })).toHaveAttribute("href", "/");

    render(<PaymentFailedPage />);
    expect(await screen.findByText("Payment Failed")).toBeInTheDocument();
  });
});
