import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LabRangeIndicators } from "@/components/clinical/lab-range-indicators";
import type { LabRangeIndicator } from "@/lib/clinical-review";

const INDICATORS: LabRangeIndicator[] = [
  {
    id: 1,
    name: "Hemoglobin",
    testDate: "Dec 27, 2026",
    valueDisplay: "13.8 g/dL",
    normDisplay: "12–16 g/dL",
    statusLabel: "Normal",
    severity: "normal",
    isOutOfRange: false,
    positionPercent: 45,
  },
  {
    id: 2,
    name: "Fasting Glucose",
    testDate: "Dec 27, 2026",
    valueDisplay: "145 mg/dL",
    normDisplay: "70–100 mg/dL",
    statusLabel: "High",
    severity: "danger",
    isOutOfRange: true,
    positionPercent: 95,
  },
];

describe("LabRangeIndicators hairline bars", () => {
  it("renders variable values, norm ranges, and severity badges", () => {
    render(<LabRangeIndicators indicators={INDICATORS} />);

    expect(screen.getByText("Hemoglobin")).toBeInTheDocument();
    expect(screen.getByText("13.8 g/dL")).toBeInTheDocument();
    expect(screen.getByText("Fasting Glucose")).toBeInTheDocument();
    expect(screen.getByText("145 mg/dL")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
  });

  it("renders empty state when no lab indicators exist", () => {
    render(<LabRangeIndicators indicators={[]} />);
    expect(screen.getByText(/No lab results recorded yet/i)).toBeInTheDocument();
  });
});
