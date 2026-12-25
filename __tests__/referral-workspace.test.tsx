import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReferralStatus, ReferralUrgency } from "@prisma/client";

const { getDoctorReferralsMock, updateReferralStatusMock, toastSuccessMock } =
  vi.hoisted(() => ({
    getDoctorReferralsMock: vi.fn(),
    updateReferralStatusMock: vi.fn(),
    toastSuccessMock: vi.fn(),
  }));

vi.mock("@/utils/services/referral-utils", () => ({
  getDoctorReferrals: getDoctorReferralsMock,
  updateReferralStatus: updateReferralStatusMock,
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
    diagnosis: "Suspected angina",
    symptoms: "Exertional dyspnea",
    current_medications: "Aspirin 81mg QD",
    allergies: "Penicillin",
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
    diagnosis: "Complex migraine",
    symptoms: "Photophobia, nausea",
    current_medications: "Sumatriptan PRN",
    allergies: "None",
    status: ReferralStatus.PENDING,
    urgency: ReferralUrgency.URGENT,
    created_at: "2026-04-02T09:00:00.000Z",
    updated_at: "2026-04-02T09:00:00.000Z",
  },
];

describe("HERMES ReferralWorkspace", () => {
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
  });

  it("renders live KPI strip, switches Outbox/Inbox tabs, filters, and accepts incoming referral with feedback", async () => {
    render(<ReferralWorkspace doctorId="doc_me" />);

    await waitFor(() => {
      expect(screen.getByText("REF-1002")).toBeInTheDocument();
    });

    const kpiStrip = screen.getByLabelText(/Referral summary metrics/i);
    expect(within(kpiStrip).getByText("Pending")).toBeInTheDocument();
    expect(within(kpiStrip).getByText("Urgent / Emergency")).toBeInTheDocument();
    expect(within(kpiStrip).getByText("Completed")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search patient, referral #/i);
    fireEvent.change(searchInput, { target: { value: "nonexistent-xyz" } });
    expect(screen.getByText(/No referrals match/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Reset filters/i })[0]);
    expect(screen.getByText("REF-1002")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Review Referral/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Carlos Diaz")).toBeInTheDocument();
    expect(within(dialog).getByText("Acute migraine with aura")).toBeInTheDocument();

    const feedbackBox = within(dialog).getByLabelText(/Feedback \/ Outcome Notes/i);
    fireEvent.change(feedbackBox, {
      target: { value: "Scheduled for urgent neurology slot" },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /Accept Referral/i }));

    await waitFor(() => {
      expect(updateReferralStatusMock).toHaveBeenCalledWith(
        "2",
        ReferralStatus.ACCEPTED,
        {
          receiving_doctor_feedback: "Scheduled for urgent neurology slot",
        }
      );
    });
    expect(toastSuccessMock).toHaveBeenCalled();
  });
});
