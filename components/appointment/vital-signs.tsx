import db from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { calculateBMI } from "@/utils";
import { format } from "date-fns";

import { checkRole } from "@/utils/roles";
import { Separator } from "../ui/separator";
import { AddVitalSigns } from "../dialogs/add-vital-signs";


interface VitalSignsProps {
  id: number | string;
  patientId: string;
  doctorId: string;
  medicalId?: string;
  appointmentId?: string;
}

const ItemCard = ({ label, value }: { label: string; value: string }) => {
  return (
    <div className="min-w-0">
      <p className="font-clinical text-base font-semibold text-foreground sm:text-lg">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
};
export const VitalSigns = async ({
  id,
  patientId,
  doctorId,
}: VitalSignsProps) => {
  const data = await db.medicalRecords.findFirst({
    where: { appointment_id: Number(id) },
    include: {
      vital_signs: {
        orderBy: { created_at: "desc" },
      },
    },
    orderBy: { created_at: "desc" },
  });

  const vitals = data?.vital_signs || null;
  const isPatient = await checkRole("PATIENT");

  return (
    <section id="vital-signs">
      <Card className="shadow-none">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Vital Signs</CardTitle>

          {!isPatient && (
            <AddVitalSigns
              patientId={patientId}
              doctorId={doctorId}
              appointmentId={id!.toString()}
              medicalId={data ? data?.id!.toString() : ""}
            />
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {vitals?.map((el) => {
            const { bmi, status, colorCode } = calculateBMI(
              el.weight || 0,
              el.height || 0
            );

            return (
              <div
                className="space-y-4 rounded-md border border-border bg-surface-subtle p-4"
                key={el?.id}
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <ItemCard
                    label="Body Temperature"
                    value={`${el?.body_temperature}°C`}
                  />
                  <ItemCard
                    label="Blood Pressure"
                    value={`${el?.systolic} / ${el?.diastolic} mmHg`}
                  />
                  <ItemCard label="Heart Rate" value={`${el?.heartRate} bpm`} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <ItemCard label="Weight" value={`${el?.weight} kg`} />
                  <ItemCard label="Height" value={`${el?.height} cm`} />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-clinical text-base font-semibold text-foreground sm:text-lg">
                        {bmi}
                      </p>
                      <span className="text-xs font-medium" style={{ color: colorCode }}>
                        ({status})
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">BMI</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <ItemCard
                    label="Respiratory Rate"
                    value={`${el?.respiratory_rate || "N/A"}`}
                  />
                  <ItemCard
                    label="Oxygen Saturation"
                    value={`${el?.oxygen_saturation || "N/A"}`}
                  />
                  <ItemCard
                    label="Reading Date"
                    value={format(el?.created_at, "MMM dd, yyyy hh:mm a")}
                  />
                </div>
                <Separator />
              </div>
            );
          })}
        </CardContent>
      </Card>
    </section>
  );
};