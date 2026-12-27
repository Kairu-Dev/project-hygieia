import { NewPatient } from '@/components/new-patient';
import { BentoPanel, PageHeader } from '@/components/primitives';
import { getPatientById } from '@/utils/services/patientFetchInfo';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import React from 'react';

const Registration = async () => {
  const { userId } = await auth();
  if (!userId) {
    redirect('/sign-in');
  }
  const { data } = await getPatientById(userId);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        title={data ? 'Update Patient Profile' : 'Patient Registration'}
        subtitle={
          data
            ? 'Review and keep your contact, emergency, and medical profile up to date.'
            : 'Complete your intake profile to book appointments and access your health portal.'
        }
      />
      <BentoPanel className="p-4 sm:p-6">
        <NewPatient data={data!} type={!data ? 'create' : 'update'} />
      </BentoPanel>
    </div>
  );
};

export default Registration;
