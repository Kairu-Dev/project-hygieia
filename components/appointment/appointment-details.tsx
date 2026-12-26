import { format } from "date-fns";

import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { SmallCard } from "../ui/small-card";
 /* eslint-disable */

interface AppointmentDetailsProps {
  id: number | string;
  patient_id: string;
  appointment_date: Date;
  time: string;
  notes?: string;
}
export const AppointmentDetails = ({
  id,
  patient_id,
  appointment_date,
  time,
  notes,
}: AppointmentDetailsProps) => {
  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Appointment Information</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SmallCard label="Appointment #" value={`#${id}`} className="font-clinical" />
          <SmallCard
            label="Date"
            value={format(appointment_date, "MMM dd, yyyy")}
            className="font-clinical"
          />
          <SmallCard label="Time" value={time} className="font-clinical" />
        </div>

        <div className="border-t border-border pt-3">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Additional Notes
          </span>
          <p className="mt-1 text-sm text-foreground">{notes || "No notes"}</p>
        </div>
      </CardContent>
    </Card>
  );
};