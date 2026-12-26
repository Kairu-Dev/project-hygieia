"use client";

import { Activity } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { classifyBloodPressure, SEVERITY_BADGE_CLASS } from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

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
  const classification = classifyBloodPressure(
    lastData?.systolic,
    lastData?.diastolic
  );

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">Blood Pressure</CardTitle>
            <p className="font-clinical text-xs text-muted-foreground">
              {lastData ? `${lastData.systolic}/${lastData.diastolic} mmHg` : "—"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "status-badge",
              SEVERITY_BADGE_CLASS[classification.severity]
            )}
          >
            {classification.label}
          </span>
          {lastData && (
            <span className="font-clinical text-xs text-muted-foreground">
              {lastData.label}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface-subtle p-3.5">
          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {lastData
                ? `${lastData.systolic}/${lastData.diastolic} mmHg`
                : "—"}
            </p>
            <p className="text-xs text-muted-foreground">Latest Reading</p>
          </div>

          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {average || "—"}
            </p>
            <p className="text-xs text-muted-foreground">Window Average (Normal 90–120 / 60–80)</p>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle px-4 text-center text-sm text-muted-foreground">
            No blood pressure readings recorded in this review window.
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <ReferenceArea
                  y1={90}
                  y2={120}
                  fill="var(--status-success)"
                  fillOpacity={0.12}
                />
                <ReferenceArea
                  y1={60}
                  y2={80}
                  fill="var(--status-info)"
                  fillOpacity={0.1}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  domain={[40, "auto"]}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={false}
                  width={34}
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
                    paddingBottom: "12px",
                    textTransform: "capitalize",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="systolic"
                  name="Systolic (mmHg)"
                  fill="var(--primary)"
                  legendType="circle"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="diastolic"
                  name="Diastolic (mmHg)"
                  fill="var(--status-info)"
                  legendType="circle"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BloodPressureChart;
