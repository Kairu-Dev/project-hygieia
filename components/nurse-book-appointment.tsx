"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  CalendarIcon,
  Activity,
  AlertTriangle,
  HeartPulse,
  Stethoscope,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AppointmentSchema } from "@/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Doctor, Patient, PriorityLevel } from "@prisma/client";
import { useRouter } from "next/navigation";
import { SubmitHandler, useForm } from "react-hook-form";
import { Button } from "./ui/button";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
import { ProfileImage } from "./profile-image";
import { CustomInput } from "./custom-input";
import { toast } from "sonner";
import { createNewAppointment } from "@/app/actions/appointment";
import AppointmentPriorityAnalyzer from "./AppointmentPriorityAnalyzer";
import { getDoctorLoadFactors } from "@/app/actions/doctor-load";
import { getDoctorWorkingDays } from "@/app/actions/doctor-schedule";
import TimeSlotSelector from "./TimeSlotSelector";

const EnhancedAppointmentSchema = AppointmentSchema.extend({
  priority_level: z.enum(["NORMAL", "URGENT", "EMERGENCY"]).default("NORMAL"),
  priority_score: z.number().default(0),
  department: z.string().optional(),
  priority_override: z.boolean().default(false),
  appointment_date: z.string().min(1, "Select appointment date"),
});

const TYPES = [
  { label: "General Consultation", value: "General Consultation" },
  { label: "General Check up", value: "General Check Up" },
  { label: "Antenatal", value: "Antenatal" },
  { label: "Maternity", value: "Maternity" },
  { label: "Emergency", value: "Emergency" },
  { label: "Follow-Up", value: "Follow Up" },
];

interface NurseBookAppointmentProps {
  patient: Patient;
  doctors: Doctor[];
  nurseId: string;
  nurseName?: string;
}

const formatDateWithUserTimezone = (date: Date | undefined) => {
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getUserTimezoneInfo = () => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offsetMinutes = new Date().getTimezoneOffset();
  const offsetHours = Math.abs(offsetMinutes / 60);
  const offsetSign = offsetMinutes <= 0 ? "+" : "-";
  return {
    timezone,
    offset: `UTC${offsetSign}${offsetHours}`,
  };
};

const generateDynamicTimes = (
  startTime: string,
  endTime: string,
  intervalMinutes = 30
) => {
  const times: { label: string; value: string }[] = [];
  const [startHour, startMin] = startTime.split(":").map(Number);
  const [endHour, endMin] = endTime.split(":").map(Number);
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  for (let minutes = startMinutes; minutes < endMinutes; minutes += intervalMinutes) {
    const hour = Math.floor(minutes / 60);
    const min = minutes % 60;
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    const timeString = `${displayHour}:${min.toString().padStart(2, "0")} ${period}`;
    times.push({ label: timeString, value: timeString });
  }

  return times;
};

const CalendarDatePicker = ({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  className = "",
  selectedDoctorId,
  doctorWorkingDays,
}: {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  selectedDoctorId?: string;
  doctorWorkingDays?: { day: string; start_time: string; close_time: string }[];
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const timezoneInfo = getUserTimezoneInfo();

  const isDateDisabled = (date: Date) => {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    maxDate.setHours(23, 59, 59, 999);

    if (checkDate > maxDate) return true;

    if (!selectedDoctorId || !doctorWorkingDays || doctorWorkingDays.length === 0) {
      return checkDate < today;
    }

    const dayNames = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ];
    const dayOfWeek = dayNames[checkDate.getDay()].toLowerCase();
    const doctorWorkingDay = doctorWorkingDays.find(
      (workingDay) => workingDay.day.toLowerCase() === dayOfWeek
    );

    if (!doctorWorkingDay) return true;
    if (checkDate < today) return true;

    if (checkDate.getTime() === today.getTime()) {
      const [closeHour, closeMinute] = doctorWorkingDay.close_time.split(":").map(Number);
      const closingTime = new Date();
      closingTime.setHours(closeHour, closeMinute, 0, 0);
      if (now >= closingTime) {
        return true;
      }
    }

    return false;
  };

  return (
    <>
      <Button
        variant="outline"
        className={cn(
          "w-full justify-start text-left font-normal bg-background border-input text-foreground hover:bg-accent",
          !value && "text-muted-foreground",
          className
        )}
        disabled={disabled}
        type="button"
        onClick={() => setIsOpen(true)}
      >
        <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
        {value ? format(value, "PPP") : <span>{placeholder}</span>}
      </Button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-popover border border-border text-popover-foreground shadow-lg rounded-lg p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-foreground font-medium">Select Date</h3>
                <p className="text-xs text-muted-foreground font-clinical mt-1">
                  {timezoneInfo.timezone} ({timezoneInfo.offset})
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label="Close date picker"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <Calendar
              mode="single"
              selected={value}
              onSelect={(date) => {
                onChange(date);
                setIsOpen(false);
              }}
              disabled={isDateDisabled}
              initialFocus
              className="rounded-md border-0"
              classNames={{
                months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                month: "space-y-4",
                caption: "flex justify-center pt-1 relative items-center text-foreground",
                caption_label: "text-sm font-medium text-foreground",
                nav: "space-x-1 flex items-center",
                nav_button:
                  "h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100 text-foreground hover:bg-accent rounded-md transition-colors",
                nav_button_previous: "absolute left-1",
                nav_button_next: "absolute right-1",
                table: "w-full border-collapse space-y-1",
                head_row: "flex",
                head_cell:
                  "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
                row: "flex w-full mt-2",
                cell: "h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
                day: "h-9 w-9 p-0 font-normal text-foreground hover:bg-accent hover:text-accent-foreground rounded-md cursor-pointer transition-colors aria-selected:opacity-100",
                day_selected:
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                day_today: "bg-muted text-primary font-semibold",
                day_outside:
                  "text-muted-foreground opacity-50 aria-selected:bg-primary/20 aria-selected:text-foreground aria-selected:opacity-60",
                day_disabled:
                  "text-muted-foreground opacity-30 cursor-not-allowed hover:bg-transparent",
                day_hidden: "invisible",
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export const NurseBookAppointment = ({
  patient,
  doctors,
  nurseId,
  nurseName = "Nurse",
}: NurseBookAppointmentProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPriorityAnalyzer, setShowPriorityAnalyzer] = useState(false);
  const [doctorLoadFactors, setDoctorLoadFactors] = useState<Record<string, number>>({});
  const [priorityInfo, setPriorityInfo] = useState<{
    level: PriorityLevel;
    score: number;
    department: string;
  } | null>(null);
  const router = useRouter();
  const [physicians] = useState<Doctor[] | undefined>(doctors);
  const [doctorWorkingDays, setDoctorWorkingDays] = useState<
    { day: string; start_time: string; close_time: string }[]
  >([]);
  const [availableTimes, setAvailableTimes] = useState<{ label: string; value: string }[]>(
    []
  );
  const [loadingWorkingDays, setLoadingWorkingDays] = useState(false);

  const patientName = `${patient?.first_name} ${patient?.last_name}`;

  const form = useForm<
    z.input<typeof EnhancedAppointmentSchema>,
    unknown,
    z.output<typeof EnhancedAppointmentSchema>
  >({
    resolver: zodResolver(EnhancedAppointmentSchema),
    defaultValues: {
      doctor_id: "",
      appointment_date: "",
      time: "",
      type: "",
      note: "",
      priority_level: PriorityLevel.NORMAL,
      priority_score: 0,
    },
  });

  const getPriorityClasses = (level: PriorityLevel) => {
    switch (level) {
      case PriorityLevel.EMERGENCY:
        return {
          bg: "bg-status-danger-subtle",
          border: "border-status-danger/30",
          text: "text-status-danger-foreground",
          icon: <AlertTriangle className="h-5 w-5 text-status-danger-foreground" />,
        };
      case PriorityLevel.URGENT:
        return {
          bg: "bg-status-warning-subtle",
          border: "border-status-warning/30",
          text: "text-status-warning-foreground",
          icon: <Activity className="h-5 w-5 text-status-warning-foreground" />,
        };
      default:
        return {
          bg: "bg-status-info-subtle",
          border: "border-status-info/30",
          text: "text-status-info-foreground",
          icon: <HeartPulse className="h-5 w-5 text-status-info-foreground" />,
        };
    }
  };

  useEffect(() => {
    if (doctors.length > 0) {
      const fetchLoadFactors = async () => {
        const doctorIds = doctors.map((d) => d.id);
        const result = await getDoctorLoadFactors(doctorIds);
        if (result.success) {
          setDoctorLoadFactors(result.loadFactors);
        }
      };
      fetchLoadFactors();
    }
  }, [doctors]);

  const note = form.watch("note");
  useEffect(() => {
    if (note && note.length > 5 && !showPriorityAnalyzer) {
      setShowPriorityAnalyzer(true);
    }
  }, [note, showPriorityAnalyzer]);

  const selectedDoctorId = form.watch("doctor_id");
  const selectedDate = form.watch("appointment_date");

  useEffect(() => {
    const fetchDoctorWorkingDays = async () => {
      if (selectedDoctorId) {
        setLoadingWorkingDays(true);
        setAvailableTimes([]);
        form.setValue("time", "");

        try {
          const result = await getDoctorWorkingDays(selectedDoctorId);
          if (result.success && result.workingDays) {
            setDoctorWorkingDays(result.workingDays);
          } else {
            setDoctorWorkingDays([]);
          }
        } catch {
          setDoctorWorkingDays([]);
        } finally {
          setLoadingWorkingDays(false);
        }
      } else {
        setDoctorWorkingDays([]);
        setAvailableTimes([]);
        setLoadingWorkingDays(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchDoctorWorkingDays();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [selectedDoctorId, form]);

  useEffect(() => {
    if (selectedDate && selectedDoctorId && doctorWorkingDays.length > 0) {
      try {
        const date = new Date(selectedDate);
        const dayNames = [
          "sunday",
          "monday",
          "tuesday",
          "wednesday",
          "thursday",
          "friday",
          "saturday",
        ];
        const dayOfWeek = dayNames[date.getDay()].toLowerCase();
        const workingDay = doctorWorkingDays.find(
          (wd) => wd.day.toLowerCase() === dayOfWeek
        );

        if (workingDay) {
          setAvailableTimes(generateDynamicTimes(workingDay.start_time, workingDay.close_time, 30));
        } else {
          setAvailableTimes([]);
        }
      } catch {
        setAvailableTimes([]);
      }
    } else {
      setAvailableTimes([]);
    }
  }, [selectedDate, selectedDoctorId, doctorWorkingDays]);

  useEffect(() => {
    const currentTime = form.getValues("time");
    if (currentTime && availableTimes.length > 0) {
      const isTimeStillValid = availableTimes.some((time) => time.value === currentTime);
      if (!isTimeStillValid) {
        form.setValue("time", "");
      }
    }
  }, [availableTimes, form]);

  const handlePriorityAssigned = async (
    level: PriorityLevel,
    score: number,
    suggestedDepartment: string,
    suggestedDoctorId: string,
    isOverride = false
  ) => {
    form.setValue("appointment_date", "");
    form.setValue("time", "");
    form.setValue("priority_level", level);
    form.setValue("priority_score", score);
    form.setValue("doctor_id", suggestedDoctorId);
    form.setValue("priority_override", isOverride);

    setPriorityInfo({
      level,
      score,
      department: suggestedDepartment,
    });

    setDoctorWorkingDays([]);
    setAvailableTimes([]);
    setLoadingWorkingDays(true);

    try {
      const result = await getDoctorWorkingDays(suggestedDoctorId);
      if (result.success && result.workingDays) {
        setDoctorWorkingDays(result.workingDays);
      } else {
        setDoctorWorkingDays([]);
      }
    } catch {
      setDoctorWorkingDays([]);
    } finally {
      setLoadingWorkingDays(false);
    }

    toast.success(`Priority set to ${level} (Score: ${score})`);
  };

  const onSubmit: SubmitHandler<z.infer<typeof EnhancedAppointmentSchema>> = async (
    values
  ) => {
    try {
      setIsSubmitting(true);

      const newData = {
        ...values,
        patient_id: patient.id,
        booked_by: nurseId,
        priority_level: values.priority_level,
        priority_score: values.priority_score,
        priorityAssessment: {
          create: {
            condition: values.note || "",
            appointment_type: values.type,
            priority_score: values.priority_score,
            priority_level: values.priority_level,
            notes: `Auto-assigned priority: ${values.priority_level} (Booked by ${nurseName})`,
            patient_id: patient.id,
          },
        },
      };

      const res = await createNewAppointment(newData);

      if (res.success) {
        form.reset({});
        setPriorityInfo(null);
        setShowPriorityAnalyzer(false);
        router.refresh();
        toast.success(`Appointment booked successfully for ${patientName}`);
      }
    } catch {
      toast.error("Something went wrong. Try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const priorityStyle = priorityInfo ? getPriorityClasses(priorityInfo.level) : null;
  const watchedDate = form.watch("appointment_date");
  const watchedTime = form.watch("time");

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full flex items-center gap-2 justify-start text-sm font-medium"
        >
          <Stethoscope size={16} className="text-primary" />
          Book for {patientName}
        </Button>
      </DialogTrigger>

      <DialogContent className="bg-card border-border text-card-foreground max-w-2xl w-[100vw] h-[100vh] sm:w-[95vw] sm:h-auto sm:max-h-[85vh] md:max-h-[80vh] sm:max-w-lg md:max-w-xl lg:max-w-2xl rounded-none sm:rounded-xl flex flex-col p-3 sm:p-6 overflow-hidden">
        <DialogHeader className="flex-shrink-0 border-b border-border pb-3">
          <DialogTitle className="text-foreground text-lg sm:text-xl font-semibold flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" />
            Book Appointment for {patientName}
          </DialogTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
            <Stethoscope className="h-4 w-4" />
            <span>Booking as {nurseName}</span>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1 min-h-0">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5 py-2">
              <div className="w-full rounded-lg border border-border bg-surface-subtle p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
                <ProfileImage
                  url={patient?.img || undefined}
                  name={patientName}
                  bgColor={patient?.colorCode || undefined}
                  className="size-12 sm:size-14 border border-border"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base text-foreground truncate mb-1">
                    {patientName}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground capitalize bg-muted px-2 py-0.5 rounded-md">
                      {patient?.gender}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-status-info-foreground bg-status-info-subtle px-2 py-0.5 rounded-md">
                      <UserCheck className="h-3 w-3" />
                      Nurse Booking
                    </span>
                  </div>
                </div>
              </div>

              <CustomInput
                type="select"
                selectList={TYPES}
                control={form.control}
                name="type"
                label="Appointment Type"
                placeholder="Select an appointment type"
              />

              <CustomInput
                type="textarea"
                control={form.control}
                name="note"
                placeholder="Describe patient's symptoms or reason for appointment..."
                label="Patient Symptoms / Reason for Visit"
              />

              {showPriorityAnalyzer && (
                <div className="border rounded-lg p-3 sm:p-4 bg-surface-subtle border-border">
                  <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    Priority Analysis
                  </h3>
                  <AppointmentPriorityAnalyzer
                    patientId={patient.id}
                    appointmentNote={note || ""}
                    doctors={physicians || []}
                    onPriorityAssigned={handlePriorityAssigned}
                    doctorLoadFactors={doctorLoadFactors}
                  />
                </div>
              )}

              {priorityInfo && priorityStyle && (
                <div className="space-y-4">
                  <div
                    className={cn(
                      "p-3 rounded-lg border flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3",
                      priorityStyle.bg,
                      priorityStyle.border
                    )}
                  >
                    {priorityStyle.icon}
                    <div>
                      <p className={cn("font-medium text-sm", priorityStyle.text)}>
                        Priority: {priorityInfo.level}
                      </p>
                      <p className="text-xs text-muted-foreground font-clinical">
                        Score: {priorityInfo.score} | Department: {priorityInfo.department}
                      </p>
                    </div>
                  </div>

                  {selectedDoctorId && (
                    <div>
                      {loadingWorkingDays ? (
                        <div className="text-xs text-status-info-foreground bg-status-info-subtle border border-status-info/25 p-2.5 rounded-lg flex items-center gap-2">
                          <div className="w-3 h-3 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                          Loading doctor availability...
                        </div>
                      ) : doctorWorkingDays.length > 0 ? (
                        <div className="text-xs text-muted-foreground bg-surface-subtle border border-border p-2.5 rounded-lg">
                          Available days:{" "}
                          {doctorWorkingDays.map((wd) => wd.day).join(", ")}
                        </div>
                      ) : (
                        <div className="text-xs text-status-warning-foreground bg-status-warning-subtle border border-status-warning/25 p-2.5 rounded-lg">
                          No working days set for this doctor. Please contact admin.
                        </div>
                      )}
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="appointment_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-medium">
                          Appointment Date
                        </FormLabel>
                        <FormControl>
                          <CalendarDatePicker
                            value={field.value ? new Date(field.value) : undefined}
                            onChange={(date) => {
                              field.onChange(formatDateWithUserTimezone(date));
                            }}
                            placeholder={
                              loadingWorkingDays
                                ? "Loading doctor availability..."
                                : selectedDoctorId
                                  ? "Select appointment date"
                                  : "Select doctor first"
                            }
                            className="w-full"
                            selectedDoctorId={selectedDoctorId}
                            doctorWorkingDays={doctorWorkingDays}
                            disabled={loadingWorkingDays}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="time"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <TimeSlotSelector
                            selectedDoctorId={selectedDoctorId}
                            selectedDate={selectedDate}
                            availableTimes={availableTimes}
                            selectedTime={field.value}
                            onTimeSelect={field.onChange}
                            disabled={isSubmitting || loadingWorkingDays}
                            patientId={patient.id}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </form>
          </Form>
        </div>

        <div className="flex-shrink-0 border-t border-border pt-3 bg-card sticky bottom-0">
          <Button
            disabled={
              isSubmitting ||
              !form.formState.isValid ||
              !priorityInfo ||
              !watchedDate ||
              !watchedTime
            }
            type="submit"
            onClick={form.handleSubmit(onSubmit)}
            variant={
              priorityInfo?.level === PriorityLevel.EMERGENCY ? "destructive" : "default"
            }
            className="w-full flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                Booking Appointment...
              </>
            ) : (
              <>
                <Stethoscope className="h-4 w-4" />
                Book Appointment for {patientName}
              </>
            )}
          </Button>

          <div className="mt-2 text-xs text-muted-foreground space-y-1">
            {!priorityInfo && (
              <p className="flex items-center gap-1.5">
                <Activity className="h-3 w-3" />
                Complete symptom description to analyze priority
              </p>
            )}
            {priorityInfo && !watchedDate && (
              <p className="flex items-center gap-1.5">
                <CalendarIcon className="h-3 w-3" />
                Select appointment date
              </p>
            )}
            {priorityInfo && watchedDate && !watchedTime && (
              <p className="flex items-center gap-1.5">
                <Activity className="h-3 w-3" />
                Select appointment time
              </p>
            )}
            {form.formState.isValid && priorityInfo && watchedDate && watchedTime && (
              <p className="flex items-center gap-1.5 text-status-success-foreground">
                <UserCheck className="h-3 w-3" />
                Ready to book appointment
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
