"use client";
/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { Clock, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// Types
interface TimeSlot {
  label: string;
  value: string;
  isAvailable: boolean;
  appointmentCount?: number;
}

interface BookedAppointment {
  id: number;
  time: string;
  status: 'PENDING' | 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
  patient_name?: string;
  priority_level: 'NORMAL' | 'URGENT' | 'EMERGENCY';
}

interface TimeSlotSelectorProps {
  selectedDoctorId: string;
  selectedDate: string;
  availableTimes: { label: string; value: string }[];
  selectedTime: string;
  onTimeSelect: (time: string) => void;
  disabled?: boolean;
  patientId?: string; // To exclude current patient's appointments if rescheduling
}

// Server action to fetch booked appointments
const getBookedAppointments = async (
  doctorId: string, 
  date: string
): Promise<{ success: boolean; appointments: BookedAppointment[] }> => {
  try {
    const response = await fetch('/api/appointments/booked', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        doctorId,
        date,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch appointments');
    }

    const data = await response.json();
    return { success: true, appointments: data.appointments || [] };
  } catch (error) {
    console.error('Error fetching booked appointments:', error);
    return { success: false, appointments: [] };
  }
};

const TimeSlotSelector: React.FC<TimeSlotSelectorProps> = ({
  selectedDoctorId,
  selectedDate,
  availableTimes,
  selectedTime,
  onTimeSelect,
  disabled = false,
  patientId
}) => {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookedAppointments, setBookedAppointments] = useState<BookedAppointment[]>([]);

  // Fetch booked appointments when doctor or date changes
  useEffect(() => {
    const fetchBookedSlots = async () => {
      if (!selectedDoctorId || !selectedDate || availableTimes.length === 0) {
        setTimeSlots([]);
        return;
      }

      setLoading(true);
      try {
        const result = await getBookedAppointments(selectedDoctorId, selectedDate);
        
        if (result.success) {
          setBookedAppointments(result.appointments);
          
          // Process available times with booking status
          const processedSlots: TimeSlot[] = availableTimes.map(time => {
            const bookedSlot = result.appointments.find(
              apt => apt.time === time.value && 
              ['PENDING', 'SCHEDULED'].includes(apt.status) // Only consider active appointments
            );
            
            return {
              label: time.label,
              value: time.value,
              isAvailable: !bookedSlot,
              appointmentCount: result.appointments.filter(
                apt => apt.time === time.value && 
                ['PENDING', 'SCHEDULED'].includes(apt.status)
              ).length
            };
          });
          
          setTimeSlots(processedSlots);
        } else {
          // If fetch fails, assume all slots are available
          const fallbackSlots: TimeSlot[] = availableTimes.map(time => ({
            label: time.label,
            value: time.value,
            isAvailable: true,
            appointmentCount: 0
          }));
          
          setTimeSlots(fallbackSlots);
          toast.error('Could not verify slot availability. Please check with staff.');
        }
      } catch (error) {
        console.error('Error processing time slots:', error);
        toast.error('Error loading time slot availability');
      } finally {
        setLoading(false);
      }
    };

    fetchBookedSlots();
  }, [selectedDoctorId, selectedDate, availableTimes]);

  // Handle time slot selection
  const handleSlotClick = (slot: TimeSlot) => {
    if (disabled || !slot.isAvailable) {
      if (!slot.isAvailable) {
        toast.error('This time slot is already booked');
      }
      return;
    }
    
    onTimeSelect(slot.value);
  };

  const getSlotStyling = (slot: TimeSlot) => {
    const isSelected = selectedTime === slot.value;

    if (!slot.isAvailable) {
      return {
        className:
          "relative cursor-not-allowed rounded-md border border-status-danger/30 bg-status-danger-subtle px-3 py-2.5 text-sm font-medium text-status-danger-foreground opacity-70",
        icon: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      };
    }

    if (isSelected) {
      return {
        className:
          "cursor-pointer rounded-md border border-primary bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
        icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
      };
    }

    return {
      className:
        "cursor-pointer rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      icon: <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />,
    };
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="text-sm">Checking slot availability...</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {availableTimes.map((_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-md border border-border bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (timeSlots.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-subtle p-6 text-center">
        <Clock className="mx-auto mb-2 h-6 w-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          {!selectedDoctorId
            ? "Please select a doctor first"
            : !selectedDate
              ? "Please select a date first"
              : "No available time slots for this day"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Select Time Slot</h3>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-status-danger" aria-hidden="true" />
            Booked
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {timeSlots.map((slot) => {
          const styling = getSlotStyling(slot);
          return (
            <button
              key={slot.value}
              type="button"
              onClick={() => handleSlotClick(slot)}
              disabled={disabled || !slot.isAvailable}
              className={styling.className}
              title={!slot.isAvailable ? "This time slot is already booked" : `Select ${slot.label}`}
            >
              <span className="flex items-center justify-center gap-1.5 font-clinical">
                {styling.icon}
                <span>{slot.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {bookedAppointments.length > 0 && (
        <div className="rounded-md border border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <AlertCircle className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
            {bookedAppointments.length} appointment(s) already scheduled for this day
          </p>
          <p className="mt-1 font-clinical">
            Booked:{" "}
            {bookedAppointments
              .filter((apt) => ["PENDING", "SCHEDULED"].includes(apt.status))
              .map((apt) => apt.time)
              .join(", ")}
          </p>
        </div>
      )}

      {selectedDoctorId && selectedDate && timeSlots.length > 0 && (
        <div className="rounded-md border border-border bg-surface-subtle p-2.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Available slots:{" "}
            <strong className="font-clinical text-foreground">
              {timeSlots.filter((slot) => slot.isAvailable).length}
            </strong>{" "}
            of <span className="font-clinical">{timeSlots.length}</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default TimeSlotSelector;