import { Diagnosis, Doctor } from "@prisma/client";
import { Card } from "../ui/card";
import { Separator } from "../ui/separator";
import { User, Calendar, FileText, Activity } from "lucide-react";

interface ExtendedMedicalRecord extends Diagnosis {
  doctor: Doctor;
}

export const MedicalHistoryCard = ({
  record,
  index,
}: {
  record: ExtendedMedicalRecord;
  index: number;
}) => {
  return (
    <Card className="bg-surface-subtle p-5 shadow-none">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            <div>
              <span className="text-xs text-muted-foreground">Record ID</span>
              <p className="font-clinical text-base font-semibold text-foreground">
                #{record.id}
              </p>
            </div>
          </div>

          {index === 0 && (
            <span className="rounded-full border border-status-info/25 bg-status-info-subtle px-2.5 py-0.5 text-xs font-medium text-status-info-foreground">
              Recent
            </span>
          )}

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <div>
              <span className="text-xs text-muted-foreground">Date</span>
              <p className="font-clinical text-sm font-medium text-foreground">
                {record.created_at.toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        <Separator />

        <div className="flex items-start gap-2.5">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Diagnosis
            </span>
            <p className="mt-0.5 text-sm text-foreground">{record.diagnosis}</p>
          </div>
        </div>

        <Separator />

        <div className="flex items-start gap-2.5">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Symptoms
            </span>
            <p className="mt-0.5 text-sm text-foreground">{record.symptoms}</p>
          </div>
        </div>

        <Separator />

        <div className="flex items-start gap-2.5">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Additional Note
            </span>
            <p className="mt-0.5 text-sm text-foreground">
              {record.notes || "No additional notes"}
            </p>
          </div>
        </div>

        <Separator />

        <div className="flex items-start gap-2.5">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Doctor
            </span>
            <p className="mt-0.5 text-sm font-medium text-foreground">{record.doctor.name}</p>
            <span className="text-xs text-muted-foreground">{record.doctor.specialization}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};