"use client";

import { addVitalSigns } from "@/app/actions/appointment";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { CustomInput } from "../custom-input";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Form } from "../ui/form";
import { VitalSignsSchema } from "@/lib/validation";

interface AddVitalSignsProps {
  patientId: string;
  doctorId: string;
  appointmentId: string;
  medicalId?: string;
}

export type VitalSignsFormData = z.infer<typeof VitalSignsSchema>;

export const AddVitalSigns = ({
  patientId,
  doctorId,
  appointmentId,
  medicalId,
}: AddVitalSignsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const form = useForm<z.input<typeof VitalSignsSchema>, unknown, VitalSignsFormData>({
    resolver: zodResolver(VitalSignsSchema),
    defaultValues: {
      patient_id: patientId,
      medical_id: medicalId,
      body_temperature: undefined,
      heartRate: undefined,
      systolic: undefined,
      diastolic: undefined,
      respiratory_rate: undefined,
      oxygen_saturation: undefined,
      weight: undefined,
      height: undefined,
    },
  });

  const handleOnSubmit = async (data: VitalSignsFormData) => {
    try {
      setIsLoading(true);

      const res = await addVitalSigns(data, appointmentId, doctorId);

      if (res.success) {
        router.refresh();
        toast.success(res.msg);
        form.reset();
      } else {
        toast.error(res.msg);
      }
    } catch (error) {
      console.log(error);
      toast.error("Failed to add vital signs");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add Vital Signs</span>
          <span className="sm:hidden">Add Vitals</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] w-[95vw] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Vital Signs</DialogTitle>
          <DialogDescription>Record vital signs for the patient.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleOnSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomInput
                type="input"
                control={form.control}
                name="body_temperature"
                label="Body Temperature (Â°C)"
                placeholder="e.g., 37.5"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="heartRate"
                placeholder="e.g., 54-123"
                label="Heart Rate (BPM)"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="systolic"
                placeholder="e.g., 120"
                label="Systolic BP"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="diastolic"
                placeholder="e.g., 80"
                label="Diastolic BP"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="weight"
                placeholder="e.g., 80"
                label="Weight (kg)"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="height"
                placeholder="e.g., 175"
                label="Height (cm)"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="respiratory_rate"
                placeholder="Optional"
                label="Respiratory Rate"
              />
              <CustomInput
                type="input"
                control={form.control}
                name="oxygen_saturation"
                placeholder="Optional"
                label="Oxygen Saturation"
              />
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? "Submitting..." : "Submit"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

