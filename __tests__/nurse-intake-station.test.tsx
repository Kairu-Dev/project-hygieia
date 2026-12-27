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

  it("resets form across patients and preserves omitted optional SpO2/RR as undefined", async () => {
    const secondItem: NurseQueueItem = {
      ...sampleNurseItem,
      id: 23,
      patient: { ...sampleNurseItem.patient, id: "pat-3", first_name: "Andres" },
    };
    render(<IntakeVitalsStation items={[sampleNurseItem, secondItem]} />);

    const buttons = screen.getAllByRole("button", { name: /Quick Vitals/i });
    fireEvent.click(buttons[0]);
    fireEvent.change(screen.getByLabelText(/Systolic/i), {
      target: { value: "155" },
    });

    fireEvent.click(buttons[1]);
    expect((screen.getByLabelText(/Systolic/i) as HTMLInputElement).value).toBe(
      "120"
    );

    fireEvent.change(screen.getByLabelText(/SpO2/i), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText(/Resp Rate/i), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Vitals/i }));

    await waitFor(() => {
      expect(mockAddVitalSigns).toHaveBeenCalledWith(
        expect.objectContaining({
          patient_id: "pat-3",
          oxygen_saturation: undefined,
          respiratory_rate: undefined,
        }),
        "23",
        "doc-1"
      );
    });
  });
});
