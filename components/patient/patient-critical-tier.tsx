import Link from "next/link";
import {
  Activity,
  CalendarClock,
  HeartPulse,
  Receipt,
  Scale,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  classifyBloodPressure,
  classifyHeartRate,
  classifySpO2,
  computeBmi,
  parseHeartRateRange,
  SEVERITY_BADGE_CLASS,
  type ClinicalSeverity,
} from "@/lib/clinical-review";
import { cn } from "@/lib/utils";

export interface PatientNextAppointment {
  id: number;
  date: string;
  time: string;
  type: string;
  status: string;
  doctorName: string;
  doctorSpecialization: string;
}

export interface PatientVitalSnapshot {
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
      ? "No Data"
      : bmi < 18.5
        ? "Underweight"
        : bmi < 25
          ? "Normal"
          : bmi < 30
            ? "Overweight"
            : "Elevated";

  const vitalCards = [
    {
      label: "Blood Pressure",
      value:
        bpClass.severity !== "unknown" && latestVital
          ? `${latestVital.systolic}/${latestVital.diastolic} mmHg`
          : "—",
      badge: bpClass.label,
      severity: bpClass.severity,
      icon: Activity,
    },
    {
      label: "Heart Rate",
      value: hrRange ? `${hrRange.avg} bpm` : "—",
      badge: hrClass.label,
      severity: hrClass.severity,
      icon: HeartPulse,
    },
    {
      label: "SpO2",
      value:
        latestVital?.oxygen_saturation != null
          ? `${latestVital.oxygen_saturation}%`
          : "—",
      badge: spo2Class.label,
      severity: spo2Class.severity,
      icon: Wind,
    },
    {
      label: "BMI",
      value: bmi != null ? `${bmi}` : "—",
      badge: bmiLabel,
      severity: bmiSeverity,
      icon: Scale,
    },
  ];

  return (
    <section aria-label="Critical health and visit indicators" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="shadow-none lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <CalendarClock className="size-4 text-primary" aria-hidden="true" />
              Next Scheduled Visit
            </CardTitle>
          </CardHeader>
          <CardContent>
            {nextAppointment ? (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-foreground">
                      {nextAppointment.doctorName}
                    </p>
                    <span className="status-badge bg-status-info-subtle text-status-info-foreground">
                      {nextAppointment.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {nextAppointment.doctorSpecialization} · {nextAppointment.type}
                  </p>
                  <p className="font-clinical text-sm font-medium text-foreground">
                    {nextAppointment.date} · {nextAppointment.time}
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
                <div>
                  <p className="text-sm font-medium text-foreground">
                    No upcoming visit scheduled
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Schedule a check-up or follow-up consultation with an available physician.
                  </p>
                </div>
                <Button asChild className="min-h-[44px] shrink-0">
                  <Link href="/record/appointments">Book Appointment</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Receipt className="size-4 text-primary" aria-hidden="true" />
              Billing &amp; Account Status
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              {unpaidBillingCount > 0 ? (
                <>
                  <p className="text-sm font-semibold text-foreground">
                    {unpaidBillingCount} unpaid{" "}
                    {unpaidBillingCount === 1 ? "bill" : "bills"} pending
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Review itemized clinic invoices and complete settlement online.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">
                    All clinic bills settled
                  </p>
                  <p className="text-xs text-muted-foreground">
                    No outstanding balances on your patient account.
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
                {unpaidBillingCount > 0 ? "Review Bills" : "Billing History"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {vitalCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </span>
                <Icon
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
                {card.value}
              </p>
              <span
                className={cn(
                  "status-badge px-2 py-0.5 text-[11px]",
                  SEVERITY_BADGE_CLASS[card.severity]
                )}
              >
                {card.badge}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
