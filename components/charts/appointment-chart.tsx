"use client";

import { AppointmentsChartProps } from "@/types/data-types";
import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  Legend,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DataProps {
  data: AppointmentsChartProps;
}

export const AppointmentChart = ({ data }: DataProps) => {
  return (
    <div className="flex h-full min-h-[320px] flex-col rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Appointments
        </h2>
      </div>

      <div className="min-h-[260px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%" minHeight={260}>
          <BarChart data={data} barSize={22}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              width={32}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid var(--border)",
                backgroundColor: "var(--popover)",
                color: "var(--popover-foreground)",
                fontSize: "12px",
              }}
              itemStyle={{ color: "var(--popover-foreground)" }}
              labelStyle={{ color: "var(--muted-foreground)", marginBottom: "4px" }}
              cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
            />
            <Legend
              align="left"
              verticalAlign="top"
              wrapperStyle={{
                paddingTop: "4px",
                paddingBottom: "20px",
                textTransform: "capitalize",
                fontSize: "12px",
                color: "var(--muted-foreground)",
              }}
            />
            <Bar
              dataKey="appointment"
              fill="var(--primary)"
              legendType="circle"
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="completed"
              fill="var(--status-success)"
              legendType="circle"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};