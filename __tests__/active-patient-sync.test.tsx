import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ActivePatientProvider,
  useActivePatient,
} from "@/components/shell/active-patient-context";
import { ActivePatientSync } from "@/components/shell/active-patient-sync";
import { AllergyConflictBanner } from "@/components/clinical/allergy-conflict-banner";

function ActivePatientProbe() {
  const { activePatient } = useActivePatient();
  return (
    <div data-testid="active-patient">
      {activePatient
        ? `${activePatient.fullName}|${activePatient.mrn ?? ""}|${activePatient.allergies ?? ""}`
        : "none"}
    </div>
  );
}

describe("ActivePatientSync", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("pins the active patient in memory and clears on unmount without touching web storage", () => {
    const localSetSpy = vi.spyOn(Storage.prototype, "setItem");

    const { rerender } = render(
      <ActivePatientProvider>
        <ActivePatientProbe />
        <ActivePatientSync
          id="pat-123"
          fullName="Maria Clara"
          mrn="MRN-0042"
          ageSex="34F"
          allergies="Penicillin"
        />
      </ActivePatientProvider>
    );

    expect(screen.getByTestId("active-patient").textContent).toBe(
      "Maria Clara|MRN-0042|Penicillin"
    );
    expect(localSetSpy).not.toHaveBeenCalled();

    rerender(
      <ActivePatientProvider>
        <ActivePatientProbe />
      </ActivePatientProvider>
    );

    expect(screen.getByTestId("active-patient").textContent).toBe("none");
  });

  it("normalizes non-allergy values like None and NKDA to null in context", () => {
    render(
      <ActivePatientProvider>
        <ActivePatientProbe />
        <ActivePatientSync
          id="pat-456"
          fullName="Juan Dela Cruz"
          mrn="MRN-0099"
          ageSex="41 · M"
          allergies="No Known Allergies"
        />
      </ActivePatientProvider>
    );

    expect(screen.getByTestId("active-patient").textContent).toBe(
      "Juan Dela Cruz|MRN-0099|"
    );
  });
});

describe("AllergyConflictBanner", () => {
  it("hides when allergies are empty or indicate no known allergies", () => {
    const { container, rerender } = render(
      <AllergyConflictBanner allergies={null} />
    );
    expect(container.firstChild).toBeNull();

    rerender(<AllergyConflictBanner allergies="   " />);
    expect(container.firstChild).toBeNull();

    rerender(<AllergyConflictBanner allergies="NKDA" />);
    expect(container.firstChild).toBeNull();

    rerender(<AllergyConflictBanner allergies="No Known Allergies" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders an accessible alert banner for documented allergies", () => {
    render(<AllergyConflictBanner allergies="Penicillin, Sulfa" />);
    const alert = screen.getByRole("alert");
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain("Allergy Alert");
    expect(alert.textContent).toContain("Penicillin, Sulfa");
  });
});
