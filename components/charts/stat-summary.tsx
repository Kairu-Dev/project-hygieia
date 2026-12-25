"use client";

import Link from "next/link";
import { Button } from "../ui/button";
import { ResponsiveContainer, RadialBarChart, RadialBar } from "recharts";
import { Users } from "lucide-react";
import { formatNumber } from "@/utils";
/* eslint-disable */

export const StatSummary = ({ data, total }: { data: any; total: number }) => {
  const appointment = (data?.PENDING ?? 0) + (data?.SCHEDULED ?? 0);
  const consultation = data?.COMPLETED ?? 0;

  const totalInteractions = appointment + consultation;
  const appointmentPercentage =
    totalInteractions > 0 ? (appointment / totalInteractions) * 100 : 0;
  const consultationPercentage =
    totalInteractions > 0 ? (consultation / totalInteractions) * 100 : 0;

  const dataInfo = [
    { name: "Total", count: 100, fill: "var(--muted)" },
    {
      name: "Appointments",
      count: appointmentPercentage,
      fill: "var(--primary)",
    },
    {
      name: "Consultations",
      count: consultationPercentage,
      fill: "var(--status-success)",
    },
  ];

  return (
    <div className="flex h-full min-h-[320px] w-full flex-col rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Summary
        </h2>

        <Button asChild size="sm" variant="outline" className="text-xs">
          <Link href="/record/appointments">See details</Link>
        </Button>
      </div>

      <div className="relative my-2 min-h-[200px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%" minHeight={200}>
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="42%"
            outerRadius="98%"
            barSize={20}
            data={dataInfo}
          >
            <RadialBar background={{ fill: "var(--surface-subtle)" }} dataKey="count" />
          </RadialBarChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <Users className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          <span className="font-clinical text-xs font-semibold text-foreground">
            {formatNumber(total)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-1">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            <span className="font-clinical text-sm font-semibold text-foreground">
              {formatNumber(appointment)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Active ({appointmentPercentage.toFixed(0)}%)
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-status-success" aria-hidden="true" />
            <span className="font-clinical text-sm font-semibold text-foreground">
              {formatNumber(consultation)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Completed ({consultationPercentage.toFixed(0)}%)
          </span>
        </div>
      </div>
    </div>
  );
};