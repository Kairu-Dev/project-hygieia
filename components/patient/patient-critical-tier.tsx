import Link from "next/link";
import {
  CalendarBlank,
  Drop,
  Heartbeat,
  HeartStraight,
  Receipt,
  Scales,
} from "@phosphor-icons/react/dist/ssr";
import { BentoPanel, StatusBadge } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import {
  classifyBloodPressure,
  classifyHeartRate,
  classifySpO2,
  computeBmi,
  parseHeartRateRange,
  type ClinicalSeverity,
} from "@/lib/clinical-review";

export interface PatientNextAppointment {
  id: number;
  date: string;
  time: string;
  type: string;
  status: string;
  doctorName: string;
  doctorSpecialization: string;
}

interface PatientVitalSnapshot {
  systolic: number;
  diastolic: number;
  heartRate: string;
  oxygen_saturation?: number | null;
  weight?: number | null;
  height?: number | null;
  created_at?: Date | string;
}

interface PatientCriticalTierProps {
  nextAppointment: PatientNextAppointment | null;
  latestVital: PatientVitalSnapshot | null;
  unpaidBillingCount: number;
}

function severityToBadgeVariant(severity: ClinicalSeverity) {
  if (severity === "normal") return "success" as const;
  if (severity === "warning") return "warning" as const;
  if (severity === "unknown") return "neutral" as const;
  return "danger" as const;
}

export function PatientCriticalTier({
  nextAppointment,
  latestVital,
  unpaidBillingCount,
}: PatientCriticalTierProps) {
  const bpClass = classifyBloodPressure(
    latestVital?.systolic,
    latestVital?.diastolic
  );
  const hrRange = parseHeartRateRange(latestVital?.heartRate);
  const hrClass = classifyHeartRate(hrRange?.avg);
  const spo2Class = classifySpO2(latestVital?.oxygen_saturation);
  const bmi = computeBmi(latestVital?.weight, latestVital?.height);
  const bmiSeverity: ClinicalSeverity =
    bmi == null ? "unknown" : bmi >= 18.5 && bmi < 25 ? "normal" : "warning";
  const bmiLabel =
    bmi == null
      ? "Not recorded"
      : bmi < 18.5
        ? "Low"
        : bmi < 25
          ? "Healthy"
          : bmi < 30
            ? "Slightly High"
            : "High";

  const vitalCards = [
    {
      label: "Blood Pressure",
      value:
        bpClass.severity !== "unknown" && latestVital
          ? `${latestVital.systolic}/${latestVital.diastolic}`
          : "—",
      unit: bpClass.severity !== "unknown" ? "mmHg" : "",
      badge: bpClass.label,
      severity: bpClass.severity,
      icon: <Heartbeat className="h-4 w-4 text-scrub-patient" />,
    },
    {
      label: "Heart Rate",
      value: hrRange ? `${hrRange.avg}` : "—",
      unit: hrRange ? "bpm" : "",
      badge: hrClass.label,
      severity: hrClass.severity,
      icon: <HeartStraight className="h-4 w-4 text-status-danger" />,
    },
    {
      label: "Oxygen Level",
      value:
        latestVital?.oxygen_saturation != null
          ? `${latestVital.oxygen_saturation}%`
          : "—",
      unit: "",
      badge: spo2Class.label,
      severity: spo2Class.severity,
      icon: <Drop className="h-4 w-4 text-status-info" />,
    },
    {
      label: "Body Mass Index",
      value: bmi != null ? `${bmi}` : "—",
      unit: "",
      badge: bmiLabel,
      severity: bmiSeverity,
      icon: <Scales className="h-4 w-4 text-scrub-patient" />,
    },
  ];

  return (
    <section aria-label="Your next visit and health snapshot" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <BentoPanel
          title="Your Next Visit"
          subtitle="Upcoming appointment details and quick access"
          icon={<CalendarBlank className="h-4 w-4 text-scrub-patient" />}
          className="lg:col-span-7"
        >
          {nextAppointment ? (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-bold text-foreground">
                    {nextAppointment.doctorName}
                  </p>
                  <StatusBadge variant="scrub-patient" dot>
                    {nextAppointment.status.replaceAll("_", " ")}
                  </StatusBadge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {nextAppointment.doctorSpecialization} · {nextAppointment.type}
                </p>
                <p className="font-clinical text-sm font-semibold text-foreground">
                  {nextAppointment.date} at {nextAppointment.time}
                </p>
              </div>
              <Button asChild className="min-h-[44px] shrink-0">
                <Link href={`/record/appointments/${nextAppointment.id}`}>
                  View Visit Details
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  No upcoming visit booked yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Book a check-up or follow-up whenever you are ready.
                </p>
              </div>
              <Button asChild className="min-h-[44px] shrink-0">
                <Link href="/record/appointments">Book a Visit</Link>
              </Button>
            </div>
          )}
        </BentoPanel>

        <BentoPanel
          title="Bills & Receipts (₱)"
          subtitle="Your clinic account summary in Philippine Peso"
          icon={<Receipt className="h-4 w-4 text-scrub-cashier" />}
          className="lg:col-span-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1">
              {unpaidBillingCount > 0 ? (
                <>
                  <p className="text-sm font-semibold text-foreground">
                    {unpaidBillingCount} unpaid{" "}
                    {unpaidBillingCount === 1 ? "bill" : "bills"} waiting
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Review your statement and pay securely online.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">
                    All bills are paid
                  </p>
                  <p className="text-xs text-muted-foreground">
                    You have no remaining balance at this time.
                  </p>
                </>
              )}
            </div>
            <Button
              variant={unpaidBillingCount > 0 ? "default" : "outline"}
              asChild
              className="min-h-[44px] shrink-0"
            >
              <Link href="/record/billing/patient">
                {unpaidBillingCount > 0 ? "Pay Balance" : "View Receipts"}
              </Link>
            </Button>
          </div>
        </BentoPanel>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {vitalCards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col justify-between gap-2.5 rounded-2xl border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {card.label}
              </span>
              <span aria-hidden="true">{card.icon}</span>
            </div>
            <p className="font-clinical text-xl font-bold text-foreground">
              {card.value}{" "}
              {card.unit ? (
                <span className="text-xs font-normal text-muted-foreground">
                  {card.unit}
                </span>
              ) : null}
            </p>
            <StatusBadge variant={severityToBadgeVariant(card.severity)}>
              {card.badge}
            </StatusBadge>
          </div>
        ))}
      </div>
    </section>
  );
}
