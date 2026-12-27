import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HospitalCommandView } from "@/components/admin/hospital-command-view";

describe("HospitalCommandView", () => {
  it("renders department load matrix, live ops exceptions, and ATHENA/AEGIS links", () => {
    render(
      <HospitalCommandView
        departmentLoad={[
          {
            department: "Cardiology",
            doctorsTotal: 4,
            doctorsOnDuty: 2,
            activeQueue: 12,
            emergencyCount: 1,
          },
        ]}
        exceptions={[
          {
            id: 99,
            patientName: "Juan Dela Cruz",
            doctorName: "Dr. Reyes",
            department: "Cardiology",
            priorityLevel: "EMERGENCY",
            overrideReason: "Acute chest tightness",
            time: "08:30 AM",
            status: "CHECKED_IN",
          },
        ]}
        doctorsOnDuty={[
          {
            id: "doc-1",
            name: "Dr. Reyes",
            department: "Cardiology",
            specialization: "Cardiologist",
            img: null,
          },
        ]}
        staffByRole={{
          NURSE: [],
          LAB_TECHNICIAN: [],
          CASHIER: [],
          ADMIN: [],
        }}
      />
    );

    expect(screen.getByText("Cardiology")).toBeTruthy();
    expect(screen.getByText("1 Emergency")).toBeTruthy();
    expect(screen.getByText(/Juan Dela Cruz/)).toBeTruthy();
    expect(screen.getByText(/Acute chest tightness/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /ATHENA/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /AEGIS/i })).toBeTruthy();
  });
});
