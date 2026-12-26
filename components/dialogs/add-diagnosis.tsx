"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Plus } from "lucide-react";
import { CardDescription, CardHeader } from "../ui/card";
import { Form } from "../ui/form";
import { CustomInput } from "../custom-input";
import { toast } from "sonner";
import { DiagnosisSchema } from "@/lib/validation";
import { addDiagnosis } from "@/app/actions/medical";


interface AddDiagnosisProps {
  patientId: string;
  doctorId: string;
  appointmentId: string;
  medicalId: string;

  isNurse?: boolean;
}



export type DiagnosisFormData = z.infer<typeof DiagnosisSchema>;
export const AddDiagnosis = ({
  patientId,
  doctorId,
  appointmentId,
  medicalId,
  isNurse = false,
}: AddDiagnosisProps) => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const form = useForm<DiagnosisFormData>({
    resolver: zodResolver(DiagnosisSchema),
    defaultValues: {
      patient_id: patientId,
      medical_id: medicalId,
      doctor_id: doctorId,
      symptoms: "",
      diagnosis: "",
      notes: "",
      prescribed_medications: "",
      follow_up_plan: "",
    },
  });

  const handleOnSubmit = async (data: DiagnosisFormData) => {
    try {
      setLoading(true);

      const res = await addDiagnosis(data, appointmentId);

      if (res.success) {
        toast.success(res.message);
        router.refresh();
        form.reset();
      } else {
        toast.error(res.error);
      }
    } catch (error) {
      console.log(error);
      toast.error("Failed to add diagnosis");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!isNurse && (
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add Diagnosis
            </Button>
          </DialogTrigger>

          <DialogContent className="flex max-h-[90vh] w-[95vw] max-w-2xl flex-col overflow-hidden">
            <CardHeader className="shrink-0 px-0 pt-0">
              <DialogTitle>Add New Diagnosis</DialogTitle>
              <CardDescription>
                Include relevant medical findings, prescriptions, and follow-up plans.
              </CardDescription>
            </CardHeader>

            <div className="flex-1 overflow-y-auto pr-1">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleOnSubmit)} className="space-y-4 pb-2">
                  <CustomInput
                    type="textarea"
                    control={form.control}
                    name="symptoms"
                    label="Symptoms"
                    placeholder="Enter symptoms here..."
                  />
                  <CustomInput
                    type="textarea"
                    control={form.control}
                    name="diagnosis"
                    placeholder="Enter diagnosis here..."
                    label="Diagnosis (Findings)"
                  />
                  <CustomInput
                    type="textarea"
                    control={form.control}
                    name="prescribed_medications"
                    placeholder="Enter prescriptions..."
                    label="Prescriptions for this patient"
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <CustomInput
                      type="textarea"
                      control={form.control}
                      name="notes"
                      placeholder="Optional note"
                      label="Additional Notes"
                    />
                    <CustomInput
                      type="textarea"
                      control={form.control}
                      name="follow_up_plan"
                      placeholder="Optional"
                      label="Follow Up Plan"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Processing..." : "Submit"}
                  </Button>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

