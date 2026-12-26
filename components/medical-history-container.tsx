import db from '@/lib/db';
import React from 'react'
import { MedicalHistory } from './medical-history';
 /* eslint-disable */

interface DataProps {
    id?: number | string;
    patientId: string;
}

const MedicalHistoryContainer = async({ id, patientId }: DataProps) => {

    const data = await db.medicalRecords.findMany({
        where: {patient_id: patientId},
        include: {
            diagnosis: {include: {doctor: true } },
            lab_test: true,
        },

        orderBy:{created_at: "desc"},
    });



  return (
    <> <MedicalHistory data={data} isShowProfile={false} /> </>
  )
}

export default MedicalHistoryContainer