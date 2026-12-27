import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ShiftCockpitQueue } from "@/components/doctor/shift-cockpit-queue";
import type { ShiftQueueItem } from "@/components/doctor/patient-quick-preview-drawer";

const { mockAppointmentAction, mockOverridePriority } = vi.hoisted(() => ({
  mockAppointmentAction: vi.fn().mockResolvedValue({
    success: true,
    msg: "Updated",
  }),
  mockOverridePriority: vi.fn().mockResolvedValue({
    success: true,
    msg: "Triage priority updated to EMERGENCY.",
  }),
}));

vi.mock("@/app/actions/appointment", () => ({
  appointmentAction: mockAppointmentAction,
  overrideAppointmentPriority: mockOverridePriority,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const sampleItem: ShiftQueueItem = {
  id: 101,
  appointment_date: "2026-12-27T08:00:00.000Z",
  time: "09:30 AM",
  type: "Emergency Follow-up",
  status: "CHECKED_IN",
  note: "Shortness of breath",
  priority_level: "URGENT",
  priority_score: 84,
  priority_override: false,
  override_reason: null,
  checked_in_at: "2026-12-27T09:10:00.000Z",
  patient: {
    id: "pat-1",
    first_name: "Elena",
    last_name: "Ramos",
    gender: "FEMALE",
    date_of_birth: "1990-05-10T00:00:00.000Z",
    blood_group: "O+",
    allergies: "Penicillin",
    medical_conditions: "Asthma",
    phone: "+639171234567",
    img: null,
    colorCode: null,
  },
  priorityAssessment: {
    condition: "Acute wheezing",
    priority_score: 84,
    priority_level: "URGENT",
    notes: null,
    manual_override: false,
  },
  medical: [
    {
      id: 10,
      vital_signs: [
        {
          systolic: 132,
          diastolic: 84,
          heartRate: "96",
          oxygen_saturation: 93,
          body_temperature: 37.2,
          created_at: "2026-12-27T09:12:00.000Z",
        },
      ],
    },
  ],
};

describe("ShiftCockpitQueue", () => {
  it("renders explainable triage score, allergy badge, and starts consult inline", async () => {
    render(<ShiftCockpitQueue items={[sampleItem]} />);

    expect(screen.getByText("Elena Ramos")).toBeTruthy();
    expect(screen.getByText("Score 84")).toBeTruthy();
    expect(screen.getByText("Acute wheezing")).toBeTruthy();
    expect(screen.getByText("Allergy")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Start Consult/i }));
    await waitFor(() => {
      expect(mockAppointmentAction).toHaveBeenCalledWith(
        101,
        "IN_CONSULTATION",
        expect.any(String)
      );
    });
  });

  it("opens quick-preview drawer with allergy alert and vitals", () => {
    render(<ShiftCockpitQueue items={[sampleItem]} />);
    fireEvent.click(screen.getByRole("button", { name: /Preview/i }));

    expect(screen.getByRole("alert").textContent).toContain("Penicillin");
    expect(screen.getByText("132/84 mmHg")).toBeTruthy();
  });
});
