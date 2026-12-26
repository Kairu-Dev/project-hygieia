import { AvailableDoctorProps } from '@/types/data-types'
import { checkRole } from '@/utils/roles';
import React from 'react'
import { Button } from './ui/button';
import Link from 'next/link';
import { ProfileImage } from './profile-image';
import { Card } from './ui/card';
import { daysOfWeek } from '@/utils';
 /* eslint-disable */


const getToday = () => {
    
    const today = new Date().getDay();
    return daysOfWeek[today];   
}

const todayDay = getToday();

interface Days {
    day: string;
    start_time: string;
    close_time: string;
}

interface DataProps {
    data: AvailableDoctorProps;
}

export const availableDays = ({ data }: { data: Days[] }) => {
    const isTodayWorkingDay = data?.find(
      (dayObj) => dayObj?.day?.toLowerCase() === todayDay
    );
  
    if (!isTodayWorkingDay) {
      return "Not Available";
    }
  
    // Format the start time with AM/PM
    const formatTime = (timeString: string) => {
      // Handle empty or invalid time strings
      if (!timeString) return '';
      
      // Parse the time (assuming format like "9:00" or "14:30")
      const [hours, minutes] = timeString.split(':').map(num => parseInt(num, 10));
      
      if (isNaN(hours)) return timeString; // Return original if parsing fails
      
      // Determine if it's AM or PM
      const period = hours >= 12 ? 'PM' : 'AM';
      
      // Convert to 12-hour format
      const hours12 = hours % 12 || 12;
      
      // Format the result
      return `${hours12}:${minutes?.toString().padStart(2, '0')} ${period}`;
    };
  
    const formattedStartTime = formatTime(isTodayWorkingDay.start_time);
    const formattedCloseTime = formatTime(isTodayWorkingDay.close_time);
    
    return `${formattedStartTime} - ${formattedCloseTime}`;
  };

export const AvailableDoctors = async ({ data }: DataProps) => {
  const isAdmin = await checkRole("ADMIN");

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Available Doctors
        </h2>

        {isAdmin && (
          <Button asChild size="sm" variant="outline" disabled={data?.length === 0}>
            <Link href="/record/doctors">View All</Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {data?.map((doc, id) => {
          const isAvailableToday = doc?.working_days?.some(
            (dayObj) => dayObj?.day?.toLowerCase() === todayDay
          );

          return (
            <Card
              key={id}
              className="flex gap-3.5 bg-surface-subtle p-3.5 shadow-none transition-colors hover:bg-accent/50"
            >
              <ProfileImage
                url={doc?.img}
                name={doc?.name}
                className="flex h-12 w-12 shrink-0 md:flex"
                textClassName="text-base font-semibold"
                bgColor={doc?.colorCode!}
              />

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {doc?.name}
                </h3>
                <p className="truncate text-xs capitalize text-primary">
                  {doc?.specialization}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                  <span>Today:</span>
                  <span
                    className={`font-clinical font-medium ${
                      isAvailableToday ? "text-status-success-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {availableDays({ data: doc?.working_days })}
                  </span>
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AvailableDoctors;