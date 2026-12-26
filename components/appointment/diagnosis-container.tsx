import db from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { NoDataFound } from "../no-data-found";
import { AddDiagnosis } from "../dialogs/add-diagnosis";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { checkRole } from "@/utils/roles";
import { MedicalHistoryCard } from "./medical-history-card";

export const DiagnosisContainer = async({
    patientId,
    doctorId,
    id,
} : {
    patientId: string;
    doctorId: string;
    id: string;
}) => {
   
    const isNurse = await checkRole("NURSE");
    const {userId} = await auth();

    if(!userId) redirect("/sign-in");

   


    const data = await db.medicalRecords.findFirst({
        where: { appointment_id: Number(id) },
        include: {
            diagnosis: {
                include: { doctor: true },
                orderBy: { created_at: "desc" },
            },
        },
        orderBy: { created_at: "desc" },

    });

    const diagnosis = data?.diagnosis || null;
    const isPatient = await checkRole("PATIENT")


  return (
    <div>
      {diagnosis?.length === 0 || !diagnosis ? (
        <div className="mt-8 flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border bg-card p-8">
          <NoDataFound note="No diagnosis found" />
          {!isPatient && (
            <AddDiagnosis
              patientId={patientId}
              doctorId={doctorId}
              appointmentId={id}
              medicalId={data?.id.toString() || ""}
              isNurse={isNurse}
            />
          )}
        </div>
      ) : (
        <section className="space-y-4">
          <Card className="shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
              <CardTitle className="text-base font-semibold">Diagnosis</CardTitle>
              {!isPatient && (
                <AddDiagnosis
                  patientId={patientId}
                  doctorId={doctorId}
                  appointmentId={id}
                  medicalId={data?.id.toString() || ""}
                  isNurse={isNurse}
                />
              )}
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {diagnosis?.map((record, idx) => (
                <MedicalHistoryCard key={record.id} record={record} index={idx} />
              ))}
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
};