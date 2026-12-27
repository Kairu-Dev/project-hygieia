import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/actions/appointment", () => ({
  reschedulePatientAppointment: vi.fn().mockResolvedValue({
    success: true,
    msg: "Appointment rescheduled successfully",
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import {
  PatientBookingModal,
  RescheduleAppointmentModal,
} from "@/components/patient/patient-booking-modal";

describe("PatientBookingModal and RescheduleAppointmentModal", () => {
  it("opens calm daylight booking modal listing available doctors", () => {
    render(
      <PatientBookingModal
        doctors={[
          { id: "doc_1", name: "Dr. Santos", specialization: "Family Medicine" },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Book a Visit/i }));
    expect(screen.getByText("Book a Clinic Visit")).toBeInTheDocument();
    expect(screen.getByText("Dr. Santos")).toBeInTheDocument();
    expect(screen.getByText("Family Medicine")).toBeInTheDocument();
  });

  it("opens reschedule dialog pre-filled with existing date and time", () => {
    render(
      <RescheduleAppointmentModal
        appointmentId={42}
        currentDate="2026-12-30T00:00:00Z"
        currentTime="10:00 AM"
        doctorName="Dr. Santos"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Reschedule/i }));
    expect(screen.getByText("Reschedule Visit")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2026-12-30")).toBeInTheDocument();
    expect(screen.getByDisplayValue("10:00 AM")).toBeInTheDocument();
  });
});
