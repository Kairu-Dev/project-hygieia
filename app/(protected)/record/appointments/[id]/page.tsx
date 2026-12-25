
import { AppointmentDetails } from "@/components/appointment/appointment-details";
import AppointmentQuickLinks from "@/components/appointment/appointment-quick-links";
import { BillsContainer } from "@/components/appointment/bills-container";
import ChartContainer from "@/components/appointment/chart-container";
import { DiagnosisContainer } from "@/components/appointment/diagnosis-container";
import { PatientDetailsCard } from "@/components/appointment/patient-details-card";
import { PaymentsContainer } from "@/components/appointment/payment-container";
import { VitalSigns } from "@/components/appointment/vital-signs";
import MedicalHistoryContainer from "@/components/medical-history-container";
import { getAppointmentWithMedicalRecordsById } from "@/utils/services/appointment";

const AppointmentDetailsPage = async ({
    params, searchParams
} : {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;

    
}) => {
    const { id } = await params;
    const search = await searchParams;
    const category = search?.category as string || "charts";

    const {data} = await getAppointmentWithMedicalRecordsById(Number(id));
    /* eslint-disable */



  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-8">
            { category === "charts" && <ChartContainer  id={data?.patient_id!} /> }
     
             { category === "appointments" && 

            <>

            <AppointmentDetails 
            id={data?.id!}
            patient_id={data?.patient_id!}
            appointment_date={data?.appointment_date!}
            time={data?.time!}
            notes={data?.note!}
            />

            <VitalSigns 
            id={id}
            patientId={data?.patient_id!}
            doctorId={data?.doctor_id!}
            />
            
            </>
            
             }  

            { category === "diagnosis" && (
                <DiagnosisContainer 
                id={id} 
                patientId={data?.patient_id!} 
                doctorId={data?.doctor_id!} 
                /> 
            )}

            { category === "billing" && <BillsContainer id={id}/> } 

            { category === "medical-history" && (
                /* eslint-disable */
                <MedicalHistoryContainer 
                id={id!} 
                patientId={data?.patient_id!} 
                /> 
            )} 

             { category === "payments" && <PaymentsContainer patientId={data?.patient_id!}/> } 

      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4">
        <AppointmentQuickLinks staffId={data?.doctor_id as string} patientId={data?.patient_id!} />
        <PatientDetailsCard data={data?.patient!} />
      </aside>
    </div>
  );
};

export default AppointmentDetailsPage;