import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReferralStatus, ReferralUrgency } from "@prisma/client";

const {
  getDoctorReferralsMock,
  updateReferralStatusMock,
  createReferralMock,
  getAllDoctorsMock,
  toastSuccessMock,
} = vi.hoisted(() => ({
  getDoctorReferralsMock: vi.fn(),
  updateReferralStatusMock: vi.fn(),
  createReferralMock: vi.fn(),
  getAllDoctorsMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("@/utils/services/referral-utils", () => ({
  getDoctorReferrals: getDoctorReferralsMock,
  updateReferralStatus: updateReferralStatusMock,
  createReferral: createReferralMock,
  getAllDoctors: getAllDoctorsMock,
}));

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: vi.fn(),
  },
}));

import { ReferralWorkspace } from "@/components/referrals/referral-workspace";

const SAMPLE_REFERRALS = [
  {
    id: 1,
    referral_number: "REF-1001",
    patient_id: "pat_1",
    patient: {
      id: "pat_1",
      first_name: "Ana",
      last_name: "Reyes",
      gender: "FEMALE",
      img: null,
      colorCode: null,
    },
    referring_doctor_id: "doc_me",
    referring_doctor: {
      id: "doc_me",
      name: "Dr. Me",
      specialization: "Internal Medicine",
    },
    referred_to_doctor_id: "doc_cardio",
    referred_to_doctor: {
      id: "doc_cardio",
      name: "Dr. Cardio",
      specialization: "Cardiology",
    },
    referral_date: "2026-04-01T00:00:00.000Z",
    referred_department: "cardiology",
    referral_type: "INTERNAL",
    reason_for_referral: "Persistent chest tightness",
    status: ReferralStatus.COMPLETED,
    urgency: ReferralUrgency.ROUTINE,
    created_at: "2026-04-01T08:00:00.000Z",
    updated_at: "2026-04-02T08:00:00.000Z",
  },
  {
    id: 2,
    referral_number: "REF-1002",
    patient_id: "pat_2",
    patient: {
      id: "pat_2",
      first_name: "Carlos",
      last_name: "Diaz",
      gender: "MALE",
      img: null,
      colorCode: null,
    },
    referring_doctor_id: "doc_other",
    referring_doctor: {
      id: "doc_other",
      name: "Dr. Other",
      specialization: "Family Medicine",
    },
    referred_to_doctor_id: "doc_me",
    referred_to_doctor: {
      id: "doc_me",
      name: "Dr. Me",
      specialization: "Internal Medicine",
    },
    referral_date: "2026-04-02T00:00:00.000Z",
    referred_department: "neurology",
    referral_type: "INTERNAL",
    reason_for_referral: "Acute migraine with aura",
    status: ReferralStatus.PENDING,
    urgency: ReferralUrgency.URGENT,
    created_at: "2026-04-02T09:00:00.000Z",
    updated_at: "2026-04-02T09:00:00.000Z",
  },
];

describe("HERMES ReferralManagement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDoctorReferralsMock.mockResolvedValue({
      success: true,
      data: SAMPLE_REFERRALS,
      status: 200,
    });
    updateReferralStatusMock.mockResolvedValue({
      success: true,
      data: { id: 2, status: ReferralStatus.ACCEPTED },
      status: 200,
    });
    createReferralMock.mockResolvedValue({
      success: true,
      data: { id: 3 },
      status: 201,
    });
    getAllDoctorsMock.mockResolvedValue({
      success: true,
      data: [
        {
          id: "doc_cardio",
          name: "Dr. Cardio",
          specialization: "Cardiology",
        },
      ],
      status: 200,
    });
  });

  it("switches between Inbox and Outbox tabs and accepts incoming referral in drawer", async () => {
    render(<ReferralWorkspace doctorId="doc_me" />);

    await waitFor(() => {
      expect(screen.getByText("REF-1002")).toBeInTheDocument();
    });

    const outboxTab = screen.getByRole("tab", { name: /Outbox \(Sent\)/i });
    fireEvent.click(outboxTab);
    expect(screen.getByText("REF-1001")).toBeInTheDocument();

    const inboxTab = screen.getByRole("tab", { name: /Inbox \(Received\)/i });
    fireEvent.click(inboxTab);
    expect(screen.getByText("REF-1002")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Review Referral/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(
      within(dialog).getByLabelText(/Feedback \/ Outcome Notes/i),
      { target: { value: "Accepted for urgent consult" } }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Accept Referral/i })
    );

    await waitFor(() => {
      expect(updateReferralStatusMock).toHaveBeenCalledWith(
        "2",
        ReferralStatus.ACCEPTED,
        { receiving_doctor_feedback: "Accepted for urgent consult" }
      );
    });
    expect(toastSuccessMock).toHaveBeenCalled();
  });

  it("opens Create Referral drawer with pre-filled patient context and submits", async () => {
    render(
      <ReferralWorkspace
        doctorId="doc_me"
        initialPrefill={{
          patientId: "pat_99",
          patientName: "Maria Santos",
          allergies: "Penicillin",
          summary: "BP 150/95 x3 readings",
        }}
        autoOpenCreate
      />
    );

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByDisplayValue("pat_99")).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue("Penicillin")).toBeInTheDocument();
    expect(
      within(dialog).getByDisplayValue("BP 150/95 x3 readings")
    ).toBeInTheDocument();

    fireEvent.change(
      within(dialog).getByLabelText(/Reason for Referral/i),
      { target: { value: "Evaluate resistant hypertension" } }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Send Referral/i })
    );

    await waitFor(() => {
      expect(createReferralMock).toHaveBeenCalledWith(
        expect.objectContaining({
          patient_id: "pat_99",
          referring_doctor_id: "doc_me",
          reason_for_referral: "Evaluate resistant hypertension",
          allergies: "Penicillin",
        })
      );
    });
    expect(toastSuccessMock).toHaveBeenCalled();
  });
});
