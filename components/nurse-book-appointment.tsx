"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  CalendarIcon,
  Activity,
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
import { parseIsoDateToLocalDate } from "@/lib/algorithms/doctor-matching";
import {
  findWorkingDayForDate,
  generateDoctorTimeSlots,
} from "@/lib/algorithms/timeslot-engine";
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
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    mode: "onChange",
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

  useEffect(() => {
    if (doctors.length === 0) return;
    let cancelled = false;
    const fetchLoadFactors = async () => {
      const doctorIds = doctors.map((d) => d.id);
      const result = await getDoctorLoadFactors(doctorIds);
      if (!cancelled && result.success) {
        setDoctorLoadFactors(result.loadFactors);
      }
    };
    fetchLoadFactors();
    return () => {
      cancelled = true;
    };
  }, [doctors]);

  const note = form.watch("note");
  const selectedDoctorId = form.watch("doctor_id");
  const selectedDate = form.watch("appointment_date");

  useEffect(() => {
    if (!selectedDoctorId) {
      setDoctorWorkingDays([]);
      setAvailableTimes([]);
      setLoadingWorkingDays(false);
      return;
    }

    let cancelled = false;
    setLoadingWorkingDays(true);
    setAvailableTimes([]);
    form.setValue("time", "");

    const fetchDoctorWorkingDays = async () => {
      try {
        const result = await getDoctorWorkingDays(selectedDoctorId);
        if (cancelled) return;
        if (result.success && result.workingDays) {
          setDoctorWorkingDays(result.workingDays);
        } else {
          setDoctorWorkingDays([]);
        }
      } catch {
        if (!cancelled) setDoctorWorkingDays([]);
      } finally {
        if (!cancelled) setLoadingWorkingDays(false);
      }
    };

    fetchDoctorWorkingDays();
    return () => {
      cancelled = true;
    };
  }, [selectedDoctorId, form]);

  useEffect(() => {
    if (selectedDate && selectedDoctorId && doctorWorkingDays.length > 0) {
      const workingDay = findWorkingDayForDate(doctorWorkingDays, selectedDate);
      const generated = generateDoctorTimeSlots({
        workingDay,
        slotIntervalMinutes: 30,
      });
      setAvailableTimes(
        generated.map((slot) => ({ label: slot.label, value: slot.value }))
      );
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

  const handlePriorityAssigned = useCallback(
    (
      level: PriorityLevel,
      score: number,
      suggestedDepartment: string,
      suggestedDoctorId: string,
      isOverride = false
    ) => {
      const previousDoctorId = form.getValues("doctor_id");
      const doctorChanged = previousDoctorId !== suggestedDoctorId;

      if (doctorChanged) {
        form.setValue("appointment_date", "", { shouldValidate: false });
        form.setValue("time", "", { shouldValidate: false });
        form.clearErrors(["appointment_date", "time"]);
      }

      form.setValue("priority_level", level, { shouldValidate: true });
      form.setValue("priority_score", score, { shouldValidate: true });
      form.setValue("doctor_id", suggestedDoctorId, { shouldValidate: true });
      form.setValue("priority_override", isOverride);

      setPriorityInfo({
        level,
        score,
        department: suggestedDepartment,
      });
    },
    [form]
  );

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
        form.reset();
        setPriorityInfo(null);
        setOpen(false);
        router.refresh();
        toast.success(`Appointment booked successfully for ${patientName}`, {
          id: "nurse-appointment-create-success",
        });
      } else {
        toast.error(res.msg || "Failed to book appointment. Please try again.", {
          id: "nurse-appointment-create-error",
        });
      }
    } catch {
      toast.error("Something went wrong. Try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchedDate = form.watch("appointment_date");
  const watchedTime = form.watch("time");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
          <DialogDescription className="sr-only">
            Nurse appointment booking form with symptom triage analysis and doctor schedule selection.
          </DialogDescription>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
            <Stethoscope className="h-4 w-4" />
            <span>Booking as {nurseName}</span>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1 min-h-0">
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

              {priorityInfo && (
                <div className="space-y-4">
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
                            value={parseIsoDateToLocalDate(field.value)}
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
