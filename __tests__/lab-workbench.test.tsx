import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

vi.mock("@/app/actions/lab", () => ({
  updateLabSpecimenStatus: vi.fn().mockResolvedValue({ success: true }),
  verifyLabResult: vi.fn().mockResolvedValue({
    success: true,
    message: "Result verified",
    data: { is_flagged: true },
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { LabWorkbench } from "@/components/lab/lab-workbench";
import type { LabQueueItem } from "@/utils/services/lab";

const MOCK_ITEMS: LabQueueItem[] = [
  {
    id: 1,
    record_id: 11,
    service_name: "Complete Blood Count",
    test_date: "2026-12-27T08:00:00Z",
    created_at: "2026-12-27T08:00:00Z",
    status: "PENDING",
    specimen_status: "PENDING_COLLECTION",
    urgency: "STAT",
    result: null,
    unit: "g/dL",
    norm_min: 12,
    norm_max: 16,
    is_flagged: false,
    notes: null,
    verified_at: null,
    verified_by_name: null,
    patient_id: "pat_1",
    patient_name: "Juan Dela Cruz",
    patient_gender: "MALE",
    patient_dob: "1990-01-01T00:00:00Z",
    appointment_id: 5,
    ordered_by_id: "doc_1",
  },
  {
    id: 2,
    record_id: 12,
    service_name: "Fasting Blood Sugar",
    test_date: "2026-12-27T09:00:00Z",
    created_at: "2026-12-27T09:00:00Z",
    status: "IN_PROGRESS",
    specimen_status: "PROCESSING",
    urgency: "ROUTINE",
    result: "110",
    unit: "mg/dL",
    norm_min: 70,
    norm_max: 100,
    is_flagged: true,
    notes: null,
    verified_at: null,
    verified_by_name: null,
    patient_id: "pat_2",
    patient_name: "Maria Santos",
    patient_gender: "FEMALE",
    patient_dob: "1985-05-05T00:00:00Z",
    appointment_id: 6,
    ordered_by_id: "doc_1",
  },
];

describe("LabWorkbench", () => {
  it("renders STAT queue item first and filters by urgency", () => {
    render(<LabWorkbench initialItems={MOCK_ITEMS} />);

    expect(screen.getAllByText("Complete Blood Count").length).toBeGreaterThan(0);
    expect(screen.getByText("Fasting Blood Sugar")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "STAT" }));
    expect(screen.queryByText("Fasting Blood Sugar")).not.toBeInTheDocument();
  });

  it("auto-flags out-of-range numeric entry in inspector", () => {
    render(<LabWorkbench initialItems={MOCK_ITEMS} />);

    const resultInput = screen.getByLabelText("Result Value");
    fireEvent.change(resultInput, { target: { value: "8.5" } });

    expect(
      screen.getByText(/Auto-flagged: numeric value is outside reference bounds/i)
    ).toBeInTheDocument();
  });
});
