"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface DataProps {
  average: string;
  data: {
    label: string;
    value1: number;
    value2: number;
  }[];
}

export function HeartRateChart({ average, data }: DataProps) {
  const lastData = data[data.length - 1];

  return (
    <Card className="col-span-2 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Heart Rate</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface-subtle p-4">
          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {lastData?.value1 || 0}–{lastData?.value2 || 0} bpm
            </p>
            <p className="text-xs text-muted-foreground">Recent Reading</p>
          </div>
          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {average}
            </p>
            <p className="text-xs text-muted-foreground">Average Rate</p>
          </div>
          <VisuallyHidden>
            <Button variant="outline" size="sm">
              See Insight
            </Button>
          </VisuallyHidden>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                tickLine={false}
                width={32}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  color: "var(--popover-foreground)",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="value1"
                stroke="var(--primary)"
                strokeWidth={2}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="value2"
                stroke="var(--status-success)"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}