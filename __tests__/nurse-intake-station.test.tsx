import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  IntakeVitalsStation,
  type NurseQueueItem,
} from "@/components/nurse/intake-vitals-station";

const { mockAddVitalSigns, mockAppointmentAction, mockOverridePriority } =
  vi.hoisted(() => ({
    mockAddVitalSigns: vi.fn().mockResolvedValue({ success: true, msg: "Saved" }),
    mockAppointmentAction: vi
      .fn()
      .mockResolvedValue({ success: true, msg: "Checked in" }),
    mockOverridePriority: vi
      .fn()
      .mockResolvedValue({ success: true, msg: "Escalated" }),
  }));

vi.mock("@/app/actions/appointment", () => ({
  addVitalSigns: mockAddVitalSigns,
  appointmentAction: mockAppointmentAction,
  overrideAppointmentPriority: mockOverridePriority,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const sampleNurseItem: NurseQueueItem = {
  id: 22,
  time: "10:00 AM",
  type: "General Checkup",
  status: "SCHEDULED",
  priority_level: "NORMAL",
  priority_score: 20,
  patient: {
    id: "pat-2",
    first_name: "Jose",
    last_name: "Rizal",
    gender: "MALE",
    allergies: null,
    img: null,
  },
  doctor: {
    id: "doc-1",
    name: "Dr. Santos",
    specialization: "Internal Medicine",
    department: "OPD",
  },
  medical: [],
};

describe("IntakeVitalsStation", () => {
  it("validates physiological sanity before saving quick vitals", async () => {
    render(<IntakeVitalsStation items={[sampleNurseItem]} />);

    fireEvent.click(screen.getByRole("button", { name: /Quick Vitals/i }));
    fireEvent.change(screen.getByLabelText(/Systolic/i), {
      target: { value: "70" },
    });
    fireEvent.change(screen.getByLabelText(/Diastolic/i), {
      target: { value: "110" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Vitals/i }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(mockAddVitalSigns).not.toHaveBeenCalled();
  });

  it("supports 1-click emergency escalation and check-in", async () => {
    render(<IntakeVitalsStation items={[sampleNurseItem]} />);

    fireEvent.click(screen.getByRole("button", { name: /Check In/i }));
    await waitFor(() => {
      expect(mockAppointmentAction).toHaveBeenCalledWith(
        22,
        "CHECKED_IN",
        expect.any(String)
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Escalate/i }));
    await waitFor(() => {
      expect(mockOverridePriority).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 22,
          priority_level: "EMERGENCY",
        })
      );
    });
  });
});
