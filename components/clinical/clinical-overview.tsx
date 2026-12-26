import { CalendarClock, ClipboardList } from "lucide-react";
import BloodPressureChart from "@/components/appointment/blood-pressure-chart";
import { HeartRateChart } from "@/components/appointment/heart-rate-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  deriveBodySystemsSummary,
  normalizeLabIndicators,
  parseAllergyList,
  parsePrescriptionSchedule,
} from "@/lib/clinical-review";
import type { PatientClinicalOverviewData } from "@/utils/services/medical";
import { BodySystemsCard } from "./body-systems-card";
import { LabRangeIndicators } from "./lab-range-indicators";
import { PrescriptionScheduleGrid } from "./prescription-schedule-grid";
import { SpO2ThresholdChart } from "./spo2-threshold-chart";

export interface ClinicalOverviewPatientSummary {
  name: string;
  gender?: string | null;
  dateOfBirth?: string | null;
  bloodGroup?: string | null;
  allergies?: string | null;
  medicalConditions?: string | null;
  lastVisit?: string | null;
}

interface ClinicalOverviewProps {
  patient: ClinicalOverviewPatientSummary;
  overview: PatientClinicalOverviewData;
}

export function ClinicalOverview({ patient, overview }: ClinicalOverviewProps) {
  const allergies = parseAllergyList(patient.allergies);
  const bodySystems = deriveBodySystemsSummary({
    latestVital: overview.latestVital,
    allergies: patient.allergies,
    medicalConditions: patient.medicalConditions,
  });
  const labIndicators = normalizeLabIndicators(overview.labs);
  const prescriptionItems = parsePrescriptionSchedule(
    overview.prescriptionSources
  );

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-foreground">
                {patient.name}
              </h2>
              {patient.bloodGroup && (
                <span className="status-badge bg-status-info-subtle font-clinical text-status-info-foreground">
                  {patient.bloodGroup}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {patient.gender ? patient.gender.toLowerCase() : "—"} · DOB{" "}
              <span className="font-clinical">{patient.dateOfBirth || "—"}</span>
              {" · "}Last visit{" "}
              <span className="font-clinical">
                {patient.lastVisit || "None recorded"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allergies.length > 0 ? (
              allergies.map((allergy) => (
                <span
                  key={allergy}
                  className="status-badge bg-status-warning-subtle text-status-warning-foreground"
                >
                  <span
                    className="size-1.5 rounded-full bg-status-warning"
                    aria-hidden="true"
                  />
                  {allergy}
                </span>
              ))
            ) : (
              <span className="status-badge bg-status-success-subtle text-status-success-foreground">
                No Known Allergies
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <BodySystemsCard systems={bodySystems} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BloodPressureChart
              data={overview.bpData}
              average={overview.averageBP}
            />
            <HeartRateChart
              data={overview.heartRateData}
              average={overview.averageHeartRate}
            />
          </div>

          <SpO2ThresholdChart
            data={overview.spo2Data}
            average={overview.averageSpO2}
          />
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Card className="shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <CalendarClock className="size-4 text-primary" aria-hidden="true" />
                Next Visit &amp; Care Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {overview.nextAppointment ? (
                <div className="rounded-md border border-border bg-surface-subtle p-3.5">
                  <p className="text-sm font-semibold text-foreground">
                    {overview.nextAppointment.type}
                  </p>
                  <p className="mt-0.5 font-clinical text-xs text-muted-foreground">
                    {overview.nextAppointment.date} · {overview.nextAppointment.time}
                  </p>
                  <p className="mt-1 text-xs text-foreground">
                    {overview.nextAppointment.doctorName}
                    <span className="text-muted-foreground">
                      {" "}
                      ({overview.nextAppointment.doctorSpecialization})
                    </span>
                  </p>
                </div>
              ) : (
                <p className="rounded-md border border-dashed border-border bg-surface-subtle p-3.5 text-xs text-muted-foreground">
                  No upcoming appointment scheduled.
                </p>
              )}

              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <ClipboardList className="size-3.5" aria-hidden="true" />
                  Follow-Up Notes
                </p>
                {overview.followUpNotes.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-foreground">
                    {overview.followUpNotes.map((note) => (
                      <li
                        key={note}
                        className="rounded-md border border-border bg-surface-subtle px-3 py-2"
                      >
                        {note}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No active follow-up notes documented.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <LabRangeIndicators indicators={labIndicators} />
          <PrescriptionScheduleGrid items={prescriptionItems} />
        </div>
      </div>
    </div>
  );
}
