"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface BloodPressureChartProps {
  average: string;
  data: {
    label: string;
    systolic: number;
    diastolic: number;
  }[];
}

const BloodPressureChart = ({ data, average }: BloodPressureChartProps) => {
  const lastData = data[data.length - 1];

  return (
    <Card className="col-span-2 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Blood Pressure</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface-subtle p-4">
          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {lastData?.systolic || 0}/{lastData?.diastolic || 0} mmHg
            </p>
            <p className="text-xs text-muted-foreground">Recent Reading</p>
          </div>

          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {average}
            </p>
            <p className="text-xs text-muted-foreground">7 Days Average</p>
          </div>
          <VisuallyHidden>
            <Button variant="outline" size="sm">
              See Insight
            </Button>
          </VisuallyHidden>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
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
                cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
              />
              <Legend
                align="left"
                verticalAlign="top"
                wrapperStyle={{
                  paddingTop: "4px",
                  paddingBottom: "16px",
                  textTransform: "capitalize",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="systolic" fill="var(--primary)" legendType="circle" radius={[6, 6, 0, 0]} />
              <Bar dataKey="diastolic" fill="var(--status-info)" legendType="circle" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default BloodPressureChart;