import type { Doctor } from "@prisma/client";
import { PriorityLevel } from "@prisma/client";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const getKeywordGroupsMock = vi.fn();
const getAdvancedSettingsMock = vi.fn();
const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

vi.mock("@/lib/keyword-actions", () => ({
  getKeywordGroups: (...args: unknown[]) => getKeywordGroupsMock(...args),
  getAdvancedSettings: (...args: unknown[]) => getAdvancedSettingsMock(...args),
}));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

import AppointmentPriorityAnalyzer from "@/components/AppointmentPriorityAnalyzer";
import TimeSlotSelector from "@/components/TimeSlotSelector";

const MOCK_DOCTORS = [
  {
    id: "doc-1",
    name: "Dr. Dr. Maria Santos",
    specialization: "Cardiologist",
    department: "Cardiology",
  },
  {
    id: "doc-2",
    name: "Juan Cruz",
    specialization: "Neurologist",
    department: "Neurology",
  },
] as unknown as Doctor[];

describe("AppointmentPriorityAnalyzer & TimeSlotSelector sync (BUG-11, BUG-12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getKeywordGroupsMock.mockResolvedValue([
      {
        id: "g1",
        name: "Cardiac",
        department: "Cardiology",
        isActive: true,
        keywords: [{ id: "k1", text: "chest pain", weight: 75, isActive: true }],
      },
      {
        id: "g2",
        name: "Neuro",
        department: "Neurology",
        isActive: true,
        keywords: [{ id: "k2", text: "headache", weight: 14, isActive: true }],
      },
    ]);
    getAdvancedSettingsMock.mockResolvedValue({
      emergencyThreshold: 70,
      urgentThreshold: 40,
      enableSymptomCombinations: true,
      showPartialMatches: true,
    });
  });

  it("emits assigned doctor_id cleanly, formats Dr. once, respects negation, and emits zero toasts", async () => {
    const onPriorityAssigned = vi.fn();

    render(
      <AppointmentPriorityAnalyzer
        patientId="patient-1"
        appointmentNote="no chest pain, mild headache"
        doctors={MOCK_DOCTORS}
        onPriorityAssigned={onPriorityAssigned}
        doctorLoadFactors={{ "doc-1": 5, "doc-2": 1 }}
      />
    );

    await waitFor(() => {
      expect(onPriorityAssigned).toHaveBeenCalledWith(
        PriorityLevel.NORMAL,
        14,
        "Neurology",
        "doc-2",
        false
      );
    });

    expect(screen.getByText("NORMAL")).toBeInTheDocument();
    expect(screen.getByText(/Score 14\/100/)).toBeInTheDocument();
    expect(screen.getByText(/Excluded negated mentions: chest pain/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("Dr. Dr.");
    expect(toastSuccessMock).not.toHaveBeenCalled();
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it("renders inline warning without toast spam when TimeSlotSelector booked fetch fails", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("Network error"));

    render(
      <TimeSlotSelector
        selectedDoctorId="doc-2"
        selectedDate="2026-12-28"
        availableTimes={[
          { label: "9:00 AM", value: "9:00 AM" },
          { label: "9:30 AM", value: "9:30 AM" },
        ]}
        selectedTime=""
        onTimeSelect={vi.fn()}
      />
    );

    expect(
      await screen.findByText(/Could not verify booked slots right now/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "9:00 AM" })).toBeEnabled();
    expect(toastErrorMock).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
  });
});
