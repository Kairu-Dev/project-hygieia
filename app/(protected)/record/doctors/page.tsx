import { ActionDialog } from '@/components/action-dialog-admin';
import { ViewAction } from '@/components/action-options';
import { DoctorForm } from '@/components/forms/doctor-form';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import SearchInput from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { SearchParamsProps } from '@/types';
import { checkRole } from '@/utils/roles';
import { getAllDoctors } from '@/utils/services/doctor';
import { DATA_LIMIT } from '@/utils/setting';
import { Doctor } from '@prisma/client';
import { format } from 'date-fns';
import { Users } from 'lucide-react';
import React from 'react'


const columns = [
    {
      header: "Info",
      key: "name",
    },
    {
      header: "License #",
      key: "license",
      className: "hidden md:table-cell",
    },
    {
      header: "Phone",
      key: "contact",
      className: "hidden md:table-cell",
    },
    {
      header: "Email",
      key: "email",
      className: "hidden lg:table-cell",
    },
    {
      header: "Joined Date",
      key: "created_at",
      className: "hidden xl:table-cell",
    },
    {
      header: "Actions",
      key: "action",
    },
  ];



const DoctorsList = async(props: SearchParamsProps) => {
  /* eslint-disable */

    const searchParams = await props.searchParams;
    const page = searchParams?.p || "1" as string;
    const searchQuery = searchParams?.q || "" as string;

    const {data, totalPages, totalRecords, currentPage} = await getAllDoctors({
        page,
        search: searchQuery
    })

    if (!data) return null;

    const isAdmin = await checkRole("ADMIN")


const renderRow = (item: Doctor) => (
  <tr
    key={item?.id}
    className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
  >
    <td className="py-3 pr-3">
      <div className="flex items-center gap-3">
        <ProfileImage url={item?.img!} name={item?.name} bgColor={item?.colorCode!} />
        <div className="min-w-0">
          <h3 className="truncate font-medium text-foreground">{item?.name}</h3>
          <span className="block truncate text-xs capitalize text-muted-foreground">
            {item?.specialization}
          </span>
          <div className="mt-1 space-y-0.5 text-xs text-muted-foreground md:hidden">
            <div className="font-clinical">License: {item?.license_number}</div>
            <div className="font-clinical">Phone: {item?.phone}</div>
          </div>
        </div>
      </div>
    </td>

    <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
      {item?.license_number}
    </td>
    <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
      {item?.phone}
    </td>
    <td className="hidden break-all py-3 pr-3 text-muted-foreground lg:table-cell">
      {item?.email}
    </td>
    <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
      {format(item?.created_at, 'yyyy-MM-dd')}
    </td>

    <td className="py-3">
      <div className="flex items-center justify-end gap-2">
        <ViewAction href={`doctors/${item?.id}`} />
        {isAdmin && <ActionDialog type="delete" id={item?.id} deleteType="doctor" />}
      </div>
    </td>
  </tr>
);

return (
  <div className="space-y-6">
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2">
        <Users className="h-4 w-4 text-primary" aria-hidden="true" />
        <span className="font-clinical text-lg font-semibold text-foreground">{totalRecords}</span>
        <span className="text-sm text-muted-foreground">Total Doctors</span>
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <SearchInput />
        {isAdmin && <DoctorForm />}
      </div>
    </div>

    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 border-b border-border pb-3">
        <h1 className="text-base font-semibold text-foreground sm:text-lg">Doctor Registry</h1>
      </div>

      <Table columns={columns} data={data} renderRow={renderRow} />

      {totalPages && (
        <Pagination
          totalPages={totalPages}
          currentPage={currentPage}
          totalRecords={totalRecords}
          limit={DATA_LIMIT}
        />
      )}
    </div>
  </div>
);
}

export default DoctorsList