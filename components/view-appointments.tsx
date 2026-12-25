import { getAppointmentById } from "@/utils/services/appointment";
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { calculateAge, formatDateTime } from "@/utils";
import { ProfileImage } from "./profile-image";
import {
  Calendar,
  Phone,
  User,
  Clock,
  AlertTriangle,
  Activity,
  HeartPulse,
  Stethoscope,
  UserCog,
  FileText,
  Goal,
} from "lucide-react";
import { format } from "date-fns";
import AppointmentStatusIndicator from "./appointment-status-indicator";
import { checkRole } from "@/utils/roles";
import { auth } from "@clerk/nextjs/server";
import { AppointmentAction } from "./appointment-action";

interface WorkingDay {
  day: string;
  start_time: string;
  close_time: string;
}

const getTodaysWorkingHours = (workingDays: WorkingDay[]) => {
  const today = new Date();
  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const todayName = dayNames[today.getDay()];

  return workingDays?.find((day) => day.day.toLowerCase() === todayName);
};

export const ViewAppointment = async ({ id }: { id: string | undefined }) => {
  const { data } = await getAppointmentById(Number(id!));
  const { userId } = await auth();

  if (!data) return null;

  const getPriorityBadge = (level: string) => {
    switch (level) {
      case "EMERGENCY":
        return {
          variant: "danger" as const,
          icon: <AlertTriangle className="h-3.5 w-3.5" />,
        };
      case "URGENT":
        return {
          variant: "warning" as const,
          icon: <Activity className="h-3.5 w-3.5" />,
        };
      default:
        return {
          variant: "success" as const,
          icon: <HeartPulse className="h-3.5 w-3.5" />,
        };
    }
  };

  const priorityBadge = getPriorityBadge(data.priority_level);
  const canManage = (await checkRole("ADMIN")) || data?.doctor_id === userId;
  const todaysHours = getTodaysWorkingHours(data?.doctor?.working_days || []);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-xs">
          View
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-[95vw] max-h-[92vh] md:max-w-3xl 2xl:max-w-4xl p-0 bg-card border-border text-card-foreground rounded-xl overflow-y-auto">
        <DialogHeader className="bg-surface-subtle p-6 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground tracking-tight">
                Patient Appointment Details
              </DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1 font-clinical text-xs">
                Scheduled on {formatDateTime(data?.created_at.toString())}
              </DialogDescription>
            </div>
            <Badge variant={priorityBadge.variant} className="w-fit gap-1.5 px-3 py-1">
              {priorityBadge.icon}
              <span>{data.priority_level}</span>
              {data.priority_score > 0 && (
                <span className="font-clinical opacity-80">({data.priority_score})</span>
              )}
            </Badge>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {data?.status === "CANCELLED" && (
            <div className="bg-status-danger-subtle border border-status-danger/30 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-status-danger-foreground" />
                <span className="font-semibold text-sm text-status-danger-foreground">
                  Appointment Cancelled
                </span>
              </div>
              <p className="text-foreground text-sm">
                <strong>Reason:</strong> {data?.reason || "No reason provided"}
              </p>
            </div>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Patient Information
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <div className="flex items-center gap-4 mb-4">
                  <ProfileImage
                    url={data?.patient?.img || undefined}
                    name={`${data?.patient?.first_name} ${data?.patient?.last_name}`}
                    className="size-14 border border-border"
                    textClassName="text-lg font-semibold"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-base font-semibold text-foreground truncate">
                      {data?.patient?.first_name} {data?.patient?.last_name}
                    </h4>
                    <p className="text-muted-foreground text-xs font-clinical truncate">
                      ID: {data?.patient?.id}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm text-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-clinical">
                      {calculateAge(data?.patient?.date_of_birth)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="capitalize">{data?.patient?.gender}</span>
                  </div>
                  <div className="flex items-center gap-2 col-span-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="font-clinical">{data?.patient?.phone}</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <h4 className="text-sm font-medium text-foreground mb-3">
                  Contact Information
                </h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs block mb-0.5">
                      Address
                    </span>
                    <p className="text-foreground capitalize leading-relaxed">
                      {data?.patient?.address}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block mb-0.5">
                      Email
                    </span>
                    <p className="text-foreground break-all">{data?.patient?.email}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Appointment Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-surface-subtle p-3.5 rounded-lg border border-border">
                <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  <span className="text-xs">Date</span>
                </div>
                <p className="text-sm text-foreground font-medium font-clinical">
                  {format(data?.appointment_date, "MMM dd, yyyy")}
                </p>
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-lg border border-border">
                <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="text-xs">Time</span>
                </div>
                <p className="text-sm text-foreground font-medium font-clinical">
                  {data?.time}
                </p>
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-lg border border-border">
                <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  <span className="text-xs">Type</span>
                </div>
                <p className="text-sm text-foreground font-medium">{data?.type}</p>
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-lg border border-border">
                <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                  <Activity className="h-3.5 w-3.5" />
                  <span className="text-xs">Status</span>
                </div>
                <AppointmentStatusIndicator status={data?.status} />
              </div>
            </div>

            {data?.note && (
              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <div className="flex items-center gap-2 mb-1.5">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">
                    Patient Notes / Symptoms
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{data?.note}</p>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Healthcare Team
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      Attending Physician
                    </span>
                  </div>
                  {data?.doctor?.availability_status && (
                    <Badge
                      variant={
                        data.doctor.availability_status === "AVAILABLE"
                          ? "success"
                          : "danger"
                      }
                      className="text-[11px] capitalize"
                    >
                      {data.doctor.availability_status.toLowerCase()}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <ProfileImage
                    url={data?.doctor?.img || undefined}
                    name={data?.doctor?.name}
                    className="size-12 border border-border"
                    textClassName="text-base font-semibold"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate">
                      {data?.doctor?.name}
                    </h4>
                    <p className="text-xs text-muted-foreground capitalize">
                      {data?.doctor?.specialization}
                    </p>
                    {data?.doctor?.department && (
                      <p className="text-xs text-muted-foreground">
                        {data?.doctor?.department}
                      </p>
                    )}
                    {data?.doctor?.license_number && (
                      <p className="text-xs text-muted-foreground font-clinical">
                        License: {data?.doctor?.license_number}
                      </p>
                    )}
                  </div>
                </div>

                {data?.doctor?.phone && (
                  <div className="flex items-center gap-2 mb-3 text-xs text-foreground">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-clinical">{data?.doctor?.phone}</span>
                  </div>
                )}

                <div className="bg-background p-3 rounded-md border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-foreground">
                      Today&apos;s Hours
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-clinical">
                    {todaysHours
                      ? `${todaysHours.day}: ${todaysHours.start_time} - ${todaysHours.close_time}`
                      : "Not available today"}
                  </p>
                </div>
              </div>

              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <div className="flex items-center gap-2 mb-3">
                  <UserCog className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">
                    Booking Information
                  </span>
                </div>

                {data?.bookedByStaff ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <ProfileImage
                        url={data?.bookedByStaff?.img || undefined}
                        name={data?.bookedByStaff?.name}
                        className="size-11 border border-border"
                        textClassName="text-sm font-semibold"
                      />
                      <div>
                        <h5 className="text-sm font-medium text-foreground">
                          {data?.bookedByStaff?.name}
                        </h5>
                        <p className="text-xs text-muted-foreground capitalize">
                          {data?.bookedByStaff?.role.toLowerCase()}
                        </p>
                      </div>
                    </div>
                    <div className="bg-background p-3 rounded-md border border-border text-xs text-muted-foreground space-y-1">
                      <p>
                        <span className="text-foreground font-medium">Booked by:</span>{" "}
                        {data?.bookedByStaff?.name}
                      </p>
                      <p>
                        Department: {data?.bookedByStaff?.department || "Not specified"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-background p-4 rounded-md border border-border text-center">
                    <User className="h-6 w-6 text-muted-foreground mx-auto mb-1.5" />
                    <p className="text-sm font-medium text-foreground">
                      Self-booked by patient
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Direct patient booking
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {data?.priorityAssessment && (
            <section className="bg-status-warning-subtle p-4 rounded-lg border border-status-warning/30">
              <div className="flex items-center gap-2 mb-2">
                <Goal className="h-4 w-4 text-status-warning-foreground" />
                <span className="text-sm font-medium text-status-warning-foreground">
                  Priority Assessment
                </span>
              </div>
              <div className="space-y-1 text-sm text-foreground">
                <p className="font-clinical">
                  <span className="text-muted-foreground font-sans">Score:</span>{" "}
                  {data?.priorityAssessment?.priority_score}/100
                </p>
                {data?.priorityAssessment?.notes && (
                  <p>
                    <span className="text-muted-foreground">Notes:</span>{" "}
                    {data?.priorityAssessment?.notes}
                  </p>
                )}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Appointment Guidelines
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <h4 className="text-sm font-medium text-foreground mb-2.5 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  What to Bring
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-4">
                  <li>Valid ID and insurance card</li>
                  <li>List of current medications</li>
                  <li>Previous medical records (if applicable)</li>
                  <li>Payment method or co-pay</li>
                </ul>
              </div>

              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <h4 className="text-sm font-medium text-foreground mb-2.5 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-status-warning-foreground" />
                  Important Reminders
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-4">
                  <li>Arrive 15 minutes early for check-in</li>
                  <li>Wear comfortable, loose-fitting clothing</li>
                  <li>Bring a list of questions or concerns</li>
                  <li>Inform us of any changes in symptoms</li>
                </ul>
              </div>
            </div>
          </section>

          {canManage && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground tracking-tight">
                Administrative Actions
              </h3>
              <div className="bg-surface-subtle p-4 rounded-lg border border-border">
                <AppointmentAction id={data.id} status={data?.status} />
              </div>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewAppointment;
