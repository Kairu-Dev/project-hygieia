import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import React from "react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { DiagnosisContainer } from "./appointment/diagnosis-container";

interface DataProps {
  id: string | number;
  patientId: string;
  medicalId?: string;
  doctor_id: string | number;
  label: React.ReactNode;
}
export const MedicalHistoryDialog = async ({
  id,
  patientId,
  doctor_id,
  label,
}: DataProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 rounded-full px-2.5 text-xs">
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-[425px] overflow-y-auto p-6 md:max-w-2xl 2xl:max-w-4xl">
        <DialogTitle className="sr-only">Medical History</DialogTitle>
        <DiagnosisContainer
          id={String(id)}
          patientId={patientId!}
          doctorId={String(doctor_id)}
        />
      </DialogContent>
    </Dialog>
  );
};