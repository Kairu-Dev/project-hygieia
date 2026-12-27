"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Clock } from "@phosphor-icons/react";
import { reschedulePatientAppointment } from "@/app/actions/appointment";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface RescheduleAppointmentModalProps {
  appointmentId: number;
  currentDate: string;
  currentTime: string;
  doctorName?: string;
}

export function RescheduleAppointmentModal({
  appointmentId,
  currentDate,
  currentTime,
  doctorName,
}: RescheduleAppointmentModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState(currentDate.slice(0, 10));
  const [time, setTime] = useState(currentTime);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await reschedulePatientAppointment({
        appointmentId,
        appointmentDate,
        time,
        note: note.trim() || undefined,
      });
      if (!res.success) {
        toast.error(res.msg);
        return;
      }
      toast.success(res.msg);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline" className="gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reschedule</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule Visit</DialogTitle>
          <DialogDescription>
            {doctorName
              ? `Pick a new date and time for your visit with ${doctorName}.`
              : "Pick a new date and time for your upcoming clinic visit."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`resched-date-${appointmentId}`}>New Date</Label>
            <Input
              id={`resched-date-${appointmentId}`}
              type="date"
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`resched-time-${appointmentId}`}>Preferred Time</Label>
            <Input
              id={`resched-time-${appointmentId}`}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g. 10:30 AM"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`resched-note-${appointmentId}`}>Reason / Note (Optional)</Label>
            <Textarea
              id={`resched-note-${appointmentId}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Anything your care team should know?"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Confirm New Time"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface PatientBookingModalProps {
  doctors: { id: string; name: string; specialization: string }[];
  triggerLabel?: string;
}

export function PatientBookingModal({
  doctors,
  triggerLabel = "Book a Visit",
}: PatientBookingModalProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          <span>{triggerLabel}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book a Clinic Visit</DialogTitle>
          <DialogDescription>
            Choose an available doctor below or open the full appointment schedule to pick a time slot.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          {doctors.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Doctor availability updates daily. Open the schedule to request a visit.
            </p>
          ) : (
            doctors.slice(0, 5).map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle/40 px-3 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">{doc.specialization}</p>
                </div>
                <Button size="sm" variant="outline" asChild onClick={() => setOpen(false)}>
                  <Link href={`/record/appointments?doctorId=${encodeURIComponent(doc.id)}`}>
                    Select
                  </Link>
                </Button>
              </div>
            ))
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button asChild onClick={() => setOpen(false)}>
            <Link href="/record/appointments">Open Full Schedule</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
