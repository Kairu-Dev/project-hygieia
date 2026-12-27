import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PatientCriticalTier } from "@/components/patient/patient-critical-tier";
import { PatientCareChecklist } from "@/components/patient/patient-care-checklist";

describe("Patient Care Companion Home", () => {
  it("uses plain-English copy with zero Greek codenames and displays PHP billing status", () => {
    const { container } = render(
      <div>
        <PatientCriticalTier
          nextAppointment={{
            id: 4,
            date: "Jan 10, 2027",
            time: "09:00 AM",
            type: "Check-up",
            status: "SCHEDULED",
            doctorName: "Dr. Ana Santos",
            doctorSpecialization: "Family Medicine",
          }}
          latestVital={{
            systolic: 118,
            diastolic: 76,
            heartRate: "72",
            oxygen_saturation: 99,
            weight: 62,
            height: 165,
          }}
          unpaidBillingCount={1}
        />
        <PatientCareChecklist
          nextAppointment={null}
          activePrescriptions={["Losartan 50mg"]}
          followUpPlan="Return in 2 weeks"
          unpaidBillingCount={1}
          hasCompleteProfile={true}
        />
      </div>
    );

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/ASCLEPIUS|HERMES|ATHENA|AEGIS/);
    expect(text).toContain("₱");
    expect(screen.getByText("Your Next Visit")).toBeTruthy();
    expect(screen.getByText("Your Care Checklist")).toBeTruthy();
    expect(screen.getByText("Pay Balance")).toBeTruthy();
  });
});
