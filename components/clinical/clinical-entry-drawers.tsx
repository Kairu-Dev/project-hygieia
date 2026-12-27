"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pill, Plus } from "@phosphor-icons/react";
import { toast } from "sonner";
import { addPrescription } from "@/app/actions/medical";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

export interface AddPrescriptionDrawerProps {
  patientId: string;
  doctorId: string;
  medicalId: number;
}

export function AddPrescriptionDrawer({
  patientId,
  doctorId,
  medicalId,
}: AddPrescriptionDrawerProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [drugName, setDrugName] = React.useState("");
  const [dosage, setDosage] = React.useState("");
  const [route, setRoute] = React.useState("PO");
  const [durationDays, setDurationDays] = React.useState("7");
  const [instructions, setInstructions] = React.useState("");
  const [morning, setMorning] = React.useState(true);
  const [afternoon, setAfternoon] = React.useState(false);
  const [evening, setEvening] = React.useState(true);
  const [night, setNight] = React.useState(false);
  const [prn, setPrn] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await addPrescription({
        patient_id: patientId,
        doctor_id: doctorId,
        medical_id: medicalId,
        drug_name: drugName,
        dosage,
        route: route || undefined,
        duration_days: durationDays ? Number(durationDays) : undefined,
        instructions: instructions || undefined,
        morning,
        afternoon,
        evening,
        night,
        prn,
      });
      if (res.success) {
        toast.success(res.msg);
        setOpen(false);
        setDrugName("");
        setDosage("");
        setInstructions("");
        router.refresh();
      } else {
        toast.error(res.msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Prescription
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-4 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Pill className="h-4 w-4 text-primary" aria-hidden="true" />
            New Structured Prescription
          </SheetTitle>
          <SheetDescription>
            Schedule exact 24-hour dose slots so nurses and patients see a clear
            daily adherence grid.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
          <div className="space-y-2">
            <Label htmlFor="rx-drug">Medication Name</Label>
            <Input
              id="rx-drug"
              value={drugName}
              onChange={(e) => setDrugName(e.target.value)}
              placeholder="e.g., Amoxicillin"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="rx-dosage">Dosage</Label>
              <Input
                id="rx-dosage"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="500 mg"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rx-route">Route</Label>
              <Input
                id="rx-route"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                placeholder="PO"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>24-Hour Dose Slots</Label>
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs">
              {[
                { id: "morn", label: "Morning (AM)", checked: morning, set: setMorning },
                { id: "aft", label: "Afternoon", checked: afternoon, set: setAfternoon },
                { id: "eve", label: "Evening (PM)", checked: evening, set: setEvening },
                { id: "ngt", label: "Night", checked: night, set: setNight },
                { id: "prn", label: "PRN (As needed)", checked: prn, set: setPrn },
              ].map((slot) => (
                <label
                  key={slot.id}
                  htmlFor={`rx-${slot.id}`}
                  className="flex cursor-pointer items-center gap-2 font-medium"
                >
                  <Checkbox
                    id={`rx-${slot.id}`}
                    checked={slot.checked}
                    onCheckedChange={(v) => slot.set(Boolean(v))}
                  />
                  {slot.label}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rx-duration">Duration (days)</Label>
            <Input
              id="rx-duration"
              type="number"
              min={1}
              max={365}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rx-instructions">Instructions</Label>
            <Textarea
              id="rx-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Take after meals with water..."
              rows={2}
            />
          </div>
          <SheetFooter className="mt-auto">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Prescription"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
