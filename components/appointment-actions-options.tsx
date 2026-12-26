import { checkRole } from "@/utils/roles";
import { auth } from "@clerk/nextjs/server";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Button } from "./ui/button";
import { EllipsisVertical, User } from "lucide-react";
import Link from "next/link";
import { AppointmentActionDialog } from "./appointment-action-dialog-box";
 /* eslint-disable */

//import { AppointmentActionDialog } from "./appointment-action-dialog";

interface ActionsProps {
  userId: string;
  status: string;
  patientId: string;
  doctorId: string;
  appointmentId: number;
}

export const AppointmentActionOptions = async ({
  userId,
  patientId,
  doctorId,
  status,
  appointmentId,
}: ActionsProps) => {
  const user = await auth();
  const isAdmin = await checkRole("ADMIN");

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Appointment actions"
          className="h-8 w-8 rounded-md"
        >
          <EllipsisVertical className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-56 rounded-lg border border-border bg-popover p-3 text-popover-foreground">
        <div className="flex flex-col items-start gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Actions
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="w-full justify-start"
            asChild
          >
            <Link href={`appointments/${appointmentId}`}>
              <User className="mr-2 h-4 w-4" aria-hidden="true" /> View Full Details
            </Link>
          </Button>

          {status !== "SCHEDULED" && (
            <AppointmentActionDialog
              type="approve"
              id={appointmentId}
              disabled={isAdmin || user.userId === doctorId}
            />
          )}
          <AppointmentActionDialog
            type="cancel"
            id={appointmentId}
            disabled={
              status === "PENDING" &&
              (isAdmin || user.userId === doctorId || user.userId === patientId)
            }
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};