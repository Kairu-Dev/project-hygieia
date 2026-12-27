import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/actions/cashier", () => ({
  applyEsoaAdjustments: vi.fn().mockResolvedValue({ success: true }),
  recordPaymentTender: vi.fn().mockResolvedValue({ success: true }),
  addBillServiceItem: vi.fn().mockResolvedValue({ success: true }),
  removeBillServiceItem: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { CashierDesk } from "@/components/cashier/cashier-desk";
import { PrintableEsoa } from "@/components/cashier/printable-esoa";
import { calculateEsoaBreakdown } from "@/lib/esoa";
import type { CashierInvoiceItem } from "@/utils/services/cashier";

const MOCK_INVOICES: CashierInvoiceItem[] = [
  {
    id: 21,
    appointment_id: 99,
    patient_id: "pat_1",
    patient_name: "Elena Reyes",
    patient_address: "Quezon City",
    bill_date: "2026-12-27T00:00:00Z",
    payment_date: null,
    receipt_number: 1001,
    soa_number: "SOA-20261227-21",
    status: "UNPAID",
    discount_type: "SENIOR_CITIZEN",
    discount: 200,
    osca_pwd_id: "OSCA-777",
    vat_exempt_amount: 120,
    philhealth_amount: 100,
    hmo_provider: "Maxicare",
    hmo_loa_number: "LOA-55",
    hmo_covered_amount: 50,
    total_amount: 1120,
    amount_paid: 0,
    bills: [
      {
        id: 1,
        service_id: 2,
        service_name: "Specialist Consultation",
        quantity: 1,
        unit_cost: 1120,
        total_cost: 1120,
        service_date: "2026-12-27T00:00:00Z",
      },
    ],
    tenders: [],
    breakdown: calculateEsoaBreakdown({
      grossAmount: 1120,
      discountType: "SENIOR_CITIZEN",
      philhealthAmount: 100,
      hmoCoveredAmount: 50,
      amountPaid: 0,
    }),
  },
];

describe("CashierDesk and PrintableEsoa", () => {
  it("renders invoice ledger and e-SOA inspector breakdown", () => {
    render(<CashierDesk initialInvoices={MOCK_INVOICES} services={[]} />);

    expect(screen.getAllByText("Elena Reyes").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/SOA-20261227-21/).length).toBeGreaterThan(0);
    expect(screen.getByText("Specialist Consultation")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Print e-SOA/i })).toBeInTheDocument();
  });

  it("toggles printable e-SOA view with statutory RA 9994/10754 breakdown", () => {
    render(<CashierDesk initialInvoices={MOCK_INVOICES} services={[]} />);

    fireEvent.click(screen.getByRole("button", { name: /Print e-SOA/i }));
    expect(
      screen.getByText("Electronic Statement of Account (e-SOA)")
    ).toBeInTheDocument();
    expect(screen.getByText(/Less: 12% VAT Exempt/i)).toBeInTheDocument();
    expect(screen.getByText(/OSCA\/PWD ID: OSCA-777/i)).toBeInTheDocument();
  });

  it("renders PrintableEsoa standalone cleanly", () => {
    render(<PrintableEsoa invoice={MOCK_INVOICES[0]} />);
    expect(screen.getByText(/Net Out-of-Pocket Payable/i)).toBeInTheDocument();
  });
});
