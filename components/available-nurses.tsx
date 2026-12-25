import { checkRole } from '@/utils/roles';
import React from 'react'
import { Button } from './ui/button';
import Link from 'next/link';
import { ProfileImage } from './profile-image';
import { Card } from './ui/card';
import { AvailableNurseProps } from '@/types/data-types';
import { Badge } from './ui/badge';
/* eslint-disable */

interface DataProps {
    data: AvailableNurseProps[];
}

export const AvailableNurses = async ({ data }: DataProps) => {
  const isAdmin = await checkRole("ADMIN");

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Available Nurses
        </h2>

        {isAdmin && (
          <Button asChild size="sm" variant="outline" disabled={data?.length === 0}>
            <Link href="/record/staffs">View All</Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {data?.map((staff, id) => (
          <Card
            key={id}
            className="flex gap-3.5 bg-surface-subtle p-3.5 shadow-none transition-colors hover:bg-accent/50"
          >
            <ProfileImage
              url={staff?.img}
              name={staff?.name}
              className="flex h-12 w-12 shrink-0 md:flex"
              textClassName="text-base font-semibold"
              bgColor={staff?.colorCode!}
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {staff?.name}
                </h3>
                {staff?.status && (
                  <Badge
                    variant={staff.status === "ACTIVE" ? "success" : "danger"}
                    className="shrink-0 text-[10px]"
                  >
                    {staff.status}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs capitalize text-primary">
                  {staff?.department || "General"}
                </p>
                {staff?.role && (
                  <Badge variant="outline" className="text-[10px]">
                    {staff.role}
                  </Badge>
                )}
              </div>

              {staff?.license_number && (
                <p className="text-xs text-muted-foreground">
                  License:{" "}
                  <span className="font-clinical font-medium text-foreground">
                    {staff.license_number}
                  </span>
                </p>
              )}

              {staff?.phone && (
                <p className="text-xs text-muted-foreground">
                  Contact:{" "}
                  <span className="font-clinical text-foreground">{staff.phone}</span>
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AvailableNurses;