import { cn } from '@/lib/utils';
import { ArrowUpRight, LucideIcon } from 'lucide-react';
import React from 'react';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import Link from 'next/link';
import { formatNumber } from '@/utils';

interface CardProps {
  title: string;
  icon: LucideIcon;
  note: string;
  value: number;
  className?: string;
  iconClassName?: string;
  link: string;
}

export const StatCard = ({
  title,
  icon: Icon,
  note,
  value,
  className,
  iconClassName,
  link,
}: CardProps) => {
  return (
    <Card className={cn("flex h-full flex-col justify-between", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <h3 className="text-sm font-medium capitalize text-muted-foreground">
          {title}
        </h3>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface-subtle text-primary",
            iconClassName
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </CardHeader>

      <CardContent className="pb-2">
        <p className="font-clinical text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {formatNumber(value)}
        </p>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2 pt-0">
        <p className="text-xs text-muted-foreground">{note}</p>
        <Link
          href={link}
          className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          aria-label={`See details for ${title}`}
        >
          View
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  );
};

export default StatCard;