import { format } from "date-fns";

export type ClinicalSeverity = "normal" | "warning" | "danger" | "unknown";

export interface ClinicalClassification {
  severity: ClinicalSeverity;
  label: string;
}

export interface HeartRateRange {
  low: number;
  high: number;
  avg: number;
}

export interface LatestVitalInput {
  systolic: number;
  diastolic: number;
  heartRate: string;
  oxygen_saturation?: number | null;
  respiratory_rate?: number | null;
  body_temperature?: number | null;
  weight?: number | null;
  height?: number | null;
}

export interface BodySystemSummary {
  id: "cardiovascular" | "respiratory" | "metabolic" | "allergies";
  name: string;
  status: ClinicalSeverity;
  statusLabel: string;
  metric: string;
  summary: string;
  conditions: string[];
}

export interface LabIndicatorInput {
  id: number;
  name: string;
  result: string;
  status: string;
  test_date: Date | string;
  notes?: string | null;
}

export interface LabRangeIndicator {
  id: number;
  name: string;
  valueDisplay: string;
  normDisplay: string;
  statusLabel: string;
  severity: ClinicalSeverity;
  positionPercent: number;
  isOutOfRange: boolean;
  testDate: string;
}

export type DoseSlotState = "full" | "partial" | "attention" | "none";

export interface PrescriptionScheduleItem {
  id: string;
  medication: string;
  dosage: string;
  frequencyLabel: string;
  slots: {
    morning: DoseSlotState;
    afternoon: DoseSlotState;
    evening: DoseSlotState;
    night: DoseSlotState;
  };
  asDirected: boolean;
}

const SEVERITY_RANK: Record<ClinicalSeverity, number> = {
  unknown: 0,
  normal: 1,
  warning: 2,
  danger: 3,
};

function maxSeverity(a: ClinicalSeverity, b: ClinicalSeverity): ClinicalSeverity {
  return SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b;
}

function severityLabel(severity: ClinicalSeverity): string {
  switch (severity) {
    case "normal":
      return "Normal";
    case "warning":
      return "Attention";
    case "danger":
      return "Alert";
    default:
      return "No Data";
  }
}

export function classifyBloodPressure(
  systolic?: number | null,
  diastolic?: number | null
): ClinicalClassification {
  if (
    systolic == null ||
    diastolic == null ||
    !Number.isFinite(systolic) ||
    !Number.isFinite(diastolic) ||
    systolic <= 0 ||
    diastolic <= 0
  ) {
    return { severity: "unknown", label: "No Data" };
  }

  if (systolic >= 140 || diastolic >= 90) {
    return { severity: "danger", label: "Hypertensive" };
  }

  if (systolic < 90 || diastolic < 60) {
    return { severity: "warning", label: "Hypotensive" };
  }

  if (systolic >= 120 || diastolic >= 80) {
    return { severity: "warning", label: "Elevated" };
  }

  return { severity: "normal", label: "Normal" };
}

export function classifyHeartRate(bpm?: number | null): ClinicalClassification {
  if (bpm == null || !Number.isFinite(bpm) || bpm <= 0) {
    return { severity: "unknown", label: "No Data" };
  }

  if (bpm < 50 || bpm > 115) {
    return { severity: "danger", label: bpm > 115 ? "Tachycardic" : "Bradycardic" };
  }

  if (bpm < 60 || bpm > 100) {
    return { severity: "warning", label: bpm > 100 ? "Elevated" : "Low-Normal" };
  }

  return { severity: "normal", label: "Normal" };
}

export const SEVERITY_BADGE_CLASS: Record<ClinicalSeverity, string> = {
  normal: "bg-status-success-subtle text-status-success-foreground",
  warning: "bg-status-warning-subtle text-status-warning-foreground",
  danger: "bg-status-danger-subtle text-status-danger-foreground",
  unknown: "bg-muted text-muted-foreground",
};

export function classifySpO2(spo2?: number | null): ClinicalClassification {
  if (spo2 == null || !Number.isFinite(spo2) || spo2 <= 0 || spo2 > 100) {
    return { severity: "unknown", label: "No Data" };
  }

  if (spo2 < 90) {
    return { severity: "danger", label: "Critical" };
  }

  if (spo2 < 95) {
    return { severity: "warning", label: "Caution" };
  }

  return { severity: "normal", label: "Healthy" };
}

export function parseHeartRateRange(
  heartRate: string | null | undefined
): HeartRateRange | null {
  if (!heartRate) return null;
  const numbers = heartRate
    .split(/[-–/,\s]+/)
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((num) => Number.isFinite(num) && num > 0);

  if (numbers.length === 0) return null;

  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  const avg = Math.round((low + high) / 2);
  return { low, high, avg };
}

const EMPTY_PLACEHOLDERS = new Set(["none", "n/a", "na", "nil", "-", "—", "no"]);

export function parseAllergyList(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && !EMPTY_PLACEHOLDERS.has(item.toLowerCase()));
}

export function computeBmi(
  weightKg?: number | null,
  heightCm?: number | null
): number | null {
  if (
    weightKg == null ||
    heightCm == null ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm <= 0
  ) {
    return null;
  }
  const heightMeters = heightCm > 3 ? heightCm / 100 : heightCm;
  if (heightMeters <= 0) return null;
  return Number((weightKg / (heightMeters * heightMeters)).toFixed(1));
}

export function deriveBodySystemsSummary(input: {
  latestVital?: LatestVitalInput | null;
  allergies?: string | null;
  medicalConditions?: string | null;
}): BodySystemSummary[] {
  const vital = input.latestVital ?? null;
  const allergyItems = parseAllergyList(input.allergies);
  const conditionItems = parseAllergyList(input.medicalConditions);

  const bpClass = classifyBloodPressure(vital?.systolic, vital?.diastolic);
  const hrRange = parseHeartRateRange(vital?.heartRate);
  const hrClass = classifyHeartRate(hrRange?.avg);
  const cardioStatus = maxSeverity(bpClass.severity, hrClass.severity);
  const cardioMetric =
    bpClass.severity !== "unknown" && vital
      ? `${vital.systolic}/${vital.diastolic} mmHg`
      : "No vitals";
  const cardioSummary =
    bpClass.severity !== "unknown" && hrRange
      ? `HR ${hrRange.avg} bpm · ${bpClass.label}`
      : bpClass.severity !== "unknown"
        ? bpClass.label
        : hrRange
          ? `HR ${hrRange.avg} bpm`
          : "Record blood pressure and pulse";

  const spo2Class = classifySpO2(vital?.oxygen_saturation);
  const validRespRate =
    vital?.respiratory_rate != null &&
    Number.isFinite(vital.respiratory_rate) &&
    vital.respiratory_rate > 0
      ? vital.respiratory_rate
      : null;
  let respStatus = spo2Class.severity;
  if (validRespRate != null) {
    if (validRespRate < 10 || validRespRate > 24) {
      respStatus = maxSeverity(respStatus, "danger");
    } else if (validRespRate < 12 || validRespRate > 20) {
      respStatus = maxSeverity(respStatus, "warning");
    } else if (respStatus === "unknown") {
      respStatus = "normal";
    }
  }
  const respMetric =
    spo2Class.severity !== "unknown" && vital?.oxygen_saturation != null
      ? `SpO2 ${vital.oxygen_saturation}%`
      : validRespRate != null
        ? `${validRespRate} /min`
        : "No SpO2";
  const respSummary =
    validRespRate != null
      ? `RR ${validRespRate} breaths/min · ${spo2Class.label}`
      : spo2Class.severity !== "unknown"
        ? spo2Class.label
        : "No respiratory reading";

  const bmi = computeBmi(vital?.weight, vital?.height);
  const rawTemp = vital?.body_temperature ?? null;
  const temp =
    rawTemp != null && Number.isFinite(rawTemp) && rawTemp > 0 ? rawTemp : null;
  let metabolicStatus: ClinicalSeverity = "unknown";
  if (temp != null) {
    if (temp >= 38.5 || temp < 35.5) {
      metabolicStatus = "danger";
    } else if (temp >= 37.5 || temp < 36.0) {
      metabolicStatus = "warning";
    } else {
      metabolicStatus = "normal";
    }
  }
  if (bmi != null) {
    if (bmi >= 30 || bmi < 18.5) {
      metabolicStatus = maxSeverity(metabolicStatus, "warning");
    } else if (metabolicStatus === "unknown") {
      metabolicStatus = "normal";
    }
  }
  const metabolicMetric =
    bmi != null
      ? `BMI ${bmi}`
      : temp != null
        ? `${temp.toFixed(1)} °C`
        : "No metrics";
  const metabolicSummary =
    temp != null
      ? `Temp ${temp.toFixed(1)} °C${bmi != null ? ` · BMI ${bmi}` : ""}`
      : bmi != null
        ? "Weight and height recorded"
        : "No temperature or BMI data";

  const allergyStatus: ClinicalSeverity =
    allergyItems.length > 0 ? "warning" : "normal";

  return [
    {
      id: "cardiovascular",
      name: "Cardiovascular",
      status: cardioStatus,
      statusLabel: severityLabel(cardioStatus),
      metric: cardioMetric,
      summary: cardioSummary,
      conditions: conditionItems.filter((c) =>
        /hyper|heart|card|bp|arrhyth|chol/i.test(c)
      ),
    },
    {
      id: "respiratory",
      name: "Respiratory",
      status: respStatus,
      statusLabel: severityLabel(respStatus),
      metric: respMetric,
      summary: respSummary,
      conditions: conditionItems.filter((c) =>
        /asthma|copd|lung|resp|bronch|pneum/i.test(c)
      ),
    },
    {
      id: "metabolic",
      name: "Metabolic",
      status: metabolicStatus,
      statusLabel: severityLabel(metabolicStatus),
      metric: metabolicMetric,
      summary: metabolicSummary,
      conditions: conditionItems.filter((c) =>
        /diab|thyroid|metab|obes|renal|liver/i.test(c)
      ),
    },
    {
      id: "allergies",
      name: "Allergies & Flags",
      status: allergyStatus,
      statusLabel: allergyItems.length > 0 ? `${allergyItems.length} Active` : "None Known",
      metric: allergyItems.length > 0 ? allergyItems[0] : "NKDA",
      summary:
        allergyItems.length > 0
          ? allergyItems.join(", ")
          : "No documented drug or food allergies",
      conditions: allergyItems,
    },
  ];
}

export function normalizeLabIndicators(
  labs: readonly LabIndicatorInput[]
): LabRangeIndicator[] {
  return labs.map((lab) => {
    const combined = `${lab.status} ${lab.result}`.toLowerCase();
    const isPending = /\b(pending|in progress|ordered)\b/i.test(
      lab.status.toLowerCase()
    );
    const isCritical =
      /(?<!non[- ]|not )\b(critical|high|abnormal|elevated|positive|low)\b/i.test(
        combined
      );

    let severity: ClinicalSeverity = "normal";
    let statusLabel = "Normal";
    let positionPercent = 48;

    if (isPending) {
      severity = "unknown";
      statusLabel = "Pending";
      positionPercent = 50;
    } else if (isCritical) {
      severity = /(?<!non[- ]|not )\b(critical|abnormal|positive)\b/i.test(
        combined
      )
        ? "danger"
        : "warning";
      statusLabel = severity === "danger" ? "Out of Range" : "Borderline";
      positionPercent = /\blow\b/i.test(combined) ? 16 : 84;
    }

    const parsedDate =
      lab.test_date instanceof Date ? lab.test_date : new Date(lab.test_date);
    const testDate = Number.isNaN(parsedDate.getTime())
      ? "—"
      : format(parsedDate, "MMM d, yyyy");

    return {
      id: lab.id,
      name: lab.name || "Lab Panel",
      valueDisplay: lab.result?.trim() || "Pending",
      normDisplay: isCritical ? "Ref: Normal" : "Within Norm",
      statusLabel,
      severity,
      positionPercent,
      isOutOfRange: severity === "danger" || severity === "warning",
      testDate,
    };
  });
}

export function parsePrescriptionSchedule(
  sources: readonly (string | null | undefined)[]
): PrescriptionScheduleItem[] {
  const rawLines = sources
    .flatMap((source) => (source ? source.split(/[\n;]+/) : []))
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !EMPTY_PLACEHOLDERS.has(line.toLowerCase()));

  const seen = new Set<string>();
  const items: PrescriptionScheduleItem[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const dedupeKey = line.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const lower = line.toLowerCase();
    const dosageMatch = line.match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|units|%)\b/i);
    const dosage = dosageMatch ? dosageMatch[0] : "Standard dose";

    const slots: PrescriptionScheduleItem["slots"] = {
      morning: "none",
      afternoon: "none",
      evening: "none",
      night: "none",
    };

    let frequencyLabel = "As Directed";
    let asDirected = true;

    if (/\b(qid|four times|4x|q6h)\b/i.test(lower)) {
      slots.morning = "full";
      slots.afternoon = "full";
      slots.evening = "full";
      slots.night = "full";
      frequencyLabel = "QID (4x daily)";
      asDirected = false;
    } else if (/\b(tid|three times|3x|q8h)\b/i.test(lower)) {
      slots.morning = "full";
      slots.afternoon = "full";
      slots.evening = "full";
      frequencyLabel = "TID (3x daily)";
      asDirected = false;
    } else if (/\b(bid|twice|2x|q12h)\b/i.test(lower)) {
      slots.morning = "full";
      slots.evening = "full";
      frequencyLabel = "BID (2x daily)";
      asDirected = false;
    } else if (/\b(qhs|bedtime|at night|nightly|hs)\b/i.test(lower)) {
      slots.night = "full";
      frequencyLabel = "QHS (Night)";
      asDirected = false;
    } else if (/\b(prn|as needed)\b/i.test(lower)) {
      slots.morning = "partial";
      slots.evening = "partial";
      frequencyLabel = "PRN (As needed)";
      asDirected = false;
    } else if (/\b(qd|od|once daily|1x|daily|morning|qam)\b/i.test(lower)) {
      slots.morning = "full";
      frequencyLabel = "QD (Morning)";
      asDirected = false;
    }

    const cleanName = line
      .replace(/\b(qid|tid|bid|qd|od|qhs|qam|prn|q6h|q8h|q12h|once daily|twice daily|three times daily|four times daily|as needed|at night|bedtime|daily|morning)\b/gi, "")
      .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|units|%)\b/gi, "")
      .replace(/[-,]+$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    items.push({
      id: `rx-${i}-${dedupeKey.slice(0, 16)}`,
      medication: cleanName || line,
      dosage,
      frequencyLabel,
      slots,
      asDirected,
    });
  }

  return items;
}
