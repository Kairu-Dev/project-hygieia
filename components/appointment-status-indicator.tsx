import { AppointmentStatus } from '@prisma/client';
import { CalendarCheck2, CheckCircle2, Clock, Stethoscope, UserCheck, UserX, XCircle } from 'lucide-react';
import React from 'react';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'info' | 'default'; Icon: typeof Clock }
> = {
  PENDING: { label: 'Pending', variant: 'warning', Icon: Clock },
  SCHEDULED: { label: 'Scheduled', variant: 'info', Icon: CalendarCheck2 },
  CHECKED_IN: { label: 'Checked In', variant: 'info', Icon: UserCheck },
  IN_CONSULTATION: { label: 'In Consultation', variant: 'info', Icon: Stethoscope },
  COMPLETED: { label: 'Completed', variant: 'success', Icon: CheckCircle2 },
  CANCELLED: { label: 'Cancelled', variant: 'danger', Icon: XCircle },
  NO_SHOW: { label: 'No Show', variant: 'danger', Icon: UserX },
};

const AppointmentStatusIndicator = ({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) => {
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  const Icon = meta.Icon;

  return (
    <Badge
      variant={meta.variant}
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-0.5 font-medium", className)}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
};

export default AppointmentStatusIndicator;