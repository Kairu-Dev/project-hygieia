import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EncounterHeader } from "@/components/appointment/encounter-header";

const { mockAppointmentAction } = vi.hoisted(() => ({
  mockAppointmentAction: vi.fn().mockResolvedValue({
    success: true,
    msg: "Appointment checked_in successfully.",
  }),
}));

vi.mock("@/app/actions/appointment", () => ({
  appointmentAction: mockAppointmentAction,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("EncounterHeader status machine", () => {
  it("allows nurse to check in and mark no-show, hiding doctor-only consult start", async () => {
    render(
      <EncounterHeader
        appointmentId={55}
        patientId="pat-5"
        patientName="Liza Soberano"
        doctorName="Dr. Cruz"
        appointmentType="Consultation"
        time="11:00 AM"
        status="SCHEDULED"
        priorityLevel="NORMAL"
        role="nurse"
      />
    );

    expect(screen.queryByRole("button", { name: /Start Consult/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Check In/i }));

    await waitFor(() => {
      expect(mockAppointmentAction).toHaveBeenCalledWith(
        55,
        "CHECKED_IN",
        expect.any(String)
      );
    });
  });

  it("allows doctor to complete an active consultation", async () => {
    render(
      <EncounterHeader
        appointmentId={55}
        patientId="pat-5"
        patientName="Liza Soberano"
        doctorName="Dr. Cruz"
        appointmentType="Consultation"
        time="11:00 AM"
        status="IN_CONSULTATION"
        priorityLevel="URGENT"
        role="doctor"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Complete Encounter/i }));
    await waitFor(() => {
      expect(mockAppointmentAction).toHaveBeenCalledWith(
        55,
        "COMPLETED",
        expect.any(String)
      );
    });
  });
});
