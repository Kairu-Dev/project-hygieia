import { Diagnosis, LabTest, MedicalRecords, Patient } from '@prisma/client';
import { ScrollText } from 'lucide-react';
import React from 'react';
import { Table } from './tables/table';
import { ProfileImage } from './profile-image';
import { formatDateTime } from '@/utils';
import { ViewAction } from './action-options';
import { MedicalHistoryDialog } from './medical-history-dialog';
/* eslint-disable */

export interface ExtendedMedicalHistory extends MedicalRecords {
  patient?: Patient;
  diagnosis: Diagnosis[];
  lab_test: LabTest[];
  index?: number;
}

interface DataProps {
  data: ExtendedMedicalHistory[];
  isShowProfile?: boolean;
}

export const MedicalHistory = ({ data, isShowProfile }: DataProps) => {
  const columns = [
    { header: 'No', key: 'no' },
    {
      header: 'Patient',
      key: 'name',
      className: isShowProfile ? 'table-cell' : 'hidden',
    },
    { header: 'Date & Time', key: 'medical_date' },
    { header: 'Doctor ID', key: 'doctor', className: 'hidden xl:table-cell' },
    { header: 'Diagnosis', key: 'diagnosis', className: 'hidden md:table-cell' },
    { header: 'Action', key: 'action' },
  ];

  const renderRow = (item: ExtendedMedicalHistory) => {
    const patientName = `${item?.patient?.first_name ?? ''} ${item?.patient?.last_name ?? ''}`.trim();
    return (
      <tr
        key={item.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          #{item?.id}
        </td>

        {isShowProfile && (
          <td className="py-3 pr-3">
            <div className="flex items-center gap-2.5">
              <ProfileImage url={item?.patient?.img!} name={patientName} />
              <div className="min-w-0">
                <h3 className="truncate font-medium text-foreground">{patientName}</h3>
                <span className="hidden text-xs capitalize text-muted-foreground md:flex">
                  {item?.patient?.gender?.toLowerCase()}
                </span>
              </div>
            </div>
          </td>
        )}

        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          {formatDateTime(item?.created_at.toString())}
        </td>

        <td className="hidden py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
          {item?.doctor_id}
        </td>

        <td className="hidden py-3 pr-3 md:table-cell">
          {item?.diagnosis?.length === 0 ? (
            <span className="text-xs italic text-muted-foreground">No diagnosis found</span>
          ) : (
            <MedicalHistoryDialog
              id={item?.appointment_id}
              patientId={item?.patient_id}
              doctor_id={item?.doctor_id}
              label={
                <span className="font-clinical text-sm font-medium text-primary hover:underline">
                  {item?.diagnosis?.length} found
                </span>
              }
            />
          )}
        </td>

        <td className="py-3">
          <ViewAction href={`/record/appointments/${item?.appointment_id}`} />
        </td>
      </tr>
    );
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Medical History
        </h2>
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 py-1.5">
          <ScrollText className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="font-clinical text-sm font-semibold text-foreground">
            {data?.length ?? 0}
          </span>
          <span className="text-xs text-muted-foreground">Records</span>
        </div>
      </div>

      <Table columns={columns} renderRow={renderRow} data={data} />
    </div>
  );
};

export default MedicalHistory;