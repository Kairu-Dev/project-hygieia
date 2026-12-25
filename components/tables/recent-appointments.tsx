import React from 'react';
import { Button } from '../ui/button';
import Link from 'next/link';
import { Table } from './table';
import { Appointment } from '@/types/data-types';
import { ProfileImage } from '../profile-image';
import { format } from 'date-fns';
import AppointmentStatusIndicator from '../appointment-status-indicator';
import ViewAppointment from '../view-appointments';
/* eslint-disable */

interface DataProps {
  data: any[];
}

const columns = [
  { header: "Patient", key: "name" },
  {
    header: "Date",
    key: "appointment_date",
    className: "hidden md:table-cell",
  },
  {
    header: "Time",
    key: "time",
    className: "hidden md:table-cell",
  },
  {
    header: "Doctor",
    key: "doctor",
    className: "hidden lg:table-cell",
  },
  {
    header: "Status",
    key: "status",
    className: "hidden xl:table-cell",
  },
  {
    header: "Actions",
    key: "action",
  },
];

export const RecentAppointments = ({ data }: DataProps) => {
  const renderRow = (item: Appointment) => {
    const name = `${item?.patient?.first_name ?? ""} ${item?.patient?.last_name ?? ""}`.trim();

    return (
      <tr
        key={item?.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="py-3 pr-3">
          <div className="flex items-center gap-2.5">
            <ProfileImage
              url={item?.patient?.img!}
              name={name}
              bgColor={item?.patient?.colorCode!}
            />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">
                {name}
              </h3>
              <span className="text-xs capitalize text-muted-foreground">
                {item?.patient?.gender?.toLowerCase()}
              </span>
            </div>
          </div>
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {format(item?.appointment_date, "yyyy-MM-dd")}
        </td>

        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {(() => {
            try {
              if (item?.time && /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(item.time)) {
                return format(new Date(`2000-01-01T${item.time}`), "h:mm a");
              }
              return item?.time || "N/A";
            } catch {
              return item?.time || "N/A";
            }
          })()}
        </td>

        <td className="hidden py-3 pr-3 lg:table-cell">
          <div className="flex items-center gap-2">
            <ProfileImage
              url={item?.doctor?.img!}
              name={item?.doctor.name}
            />
            <div className="min-w-0">
              <h3 className="truncate font-medium text-foreground">{item?.doctor?.name}</h3>
              <span className="text-xs capitalize text-muted-foreground">
                {item?.doctor?.specialization}
              </span>
            </div>
          </div>
        </td>

        <td className="hidden py-3 pr-3 xl:table-cell">
          <AppointmentStatusIndicator status={item?.status} />
        </td>

        <td className="py-3">
          <div className="flex items-center gap-2">
            <ViewAppointment id={item?.id} />
            <Link
              href={`/record/appointments/${item?.id}`}
              className="whitespace-nowrap text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Details
            </Link>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Recent Appointments
        </h2>

        <Button asChild size="sm" variant="outline">
          <Link href="/record/appointments">View All</Link>
        </Button>
      </div>

      <Table columns={columns} renderRow={renderRow} data={data} />
    </div>
  );
};

export default RecentAppointments;