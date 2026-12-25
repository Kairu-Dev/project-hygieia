import { PriorityLevel } from '@prisma/client';
import { AlertCircle, AlertTriangle, CircleCheck } from 'lucide-react';
import React from 'react';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

interface AppointmentPriorityIndicatorProps {
  priorityLevel: PriorityLevel;
  priorityScore: number;
  priorityOverride: boolean;
}

const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; variant: 'info' | 'warning' | 'danger'; barClass: string; Icon: typeof CircleCheck }
> = {
  NORMAL: { label: 'Normal', variant: 'info', barClass: 'bg-status-info', Icon: CircleCheck },
  URGENT: { label: 'Urgent', variant: 'warning', barClass: 'bg-status-warning', Icon: AlertTriangle },
  EMERGENCY: { label: 'Emergency', variant: 'danger', barClass: 'bg-status-danger', Icon: AlertCircle },
};

const AppointmentPriorityIndicator: React.FC<AppointmentPriorityIndicatorProps> = ({
  priorityLevel,
  priorityScore,
  priorityOverride,
}) => {
  const meta = PRIORITY_META[priorityLevel] ?? PRIORITY_META.NORMAL;
  const Icon = meta.Icon;
  const clampedScore = Math.max(0, Math.min(100, priorityScore));

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={meta.variant} className="inline-flex items-center gap-1 px-2 py-0.5">
          <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{meta.label}</span>
        </Badge>
        {priorityOverride && (
          <Badge variant="outline" className="px-1.5 py-0 text-[10px] text-muted-foreground">
            Override
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div
          className="h-1.5 w-16 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={clampedScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Priority score ${clampedScore}`}
        >
          <div className={cn('h-full rounded-full transition-all', meta.barClass)} style={{ width: `${clampedScore}%` }} />
        </div>
        <span className="font-clinical text-[11px] text-muted-foreground">
          {priorityScore}
        </span>
      </div>
    </div>
  );
};

export default AppointmentPriorityIndicator;