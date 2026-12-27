"use client";

import { HeartPulse } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { classifyHeartRate, SEVERITY_BADGE_CLASS } from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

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
  const latestDisplay = lastData
    ? lastData.value1 === lastData.value2
      ? `${lastData.value1} bpm`
      : `${lastData.value1}–${lastData.value2} bpm`
    : "—";
  const latestMid = lastData
    ? Math.round((lastData.value1 + lastData.value2) / 2)
    : null;
  const classification = classifyHeartRate(latestMid);

  const ecgPoints = data.map((point) => ({
    label: point.label,
    bpm: Math.round((point.value1 + point.value2) / 2),
    min: point.value1,
    max: point.value2,
  }));

  const abnormalPoints = ecgPoints.filter((p) => p.min < 60 || p.max > 100);

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-foreground">
            <HeartPulse className="size-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">Heart Rate</CardTitle>
            <p className="font-clinical text-xs text-muted-foreground">
              {latestDisplay}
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
              {latestDisplay}
            </p>
            <p className="text-xs text-muted-foreground">Latest Reading</p>
          </div>
          <div>
            <p className="font-clinical text-lg font-semibold text-foreground sm:text-xl">
              {average || "—"}
            </p>
            <p className="text-xs text-muted-foreground">Average Rate (Normal 60–100 bpm)</p>
          </div>
        </div>

        {ecgPoints.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle px-4 text-center text-sm text-muted-foreground">
            No heart rate readings recorded in this review window.
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ecgPoints}>
                <CartesianGrid
                  strokeDasharray="2 4"
                  vertical={false}
                  stroke="var(--border)"
                />
                <ReferenceArea
                  y1={60}
                  y2={100}
                  fill="var(--muted)"
                  fillOpacity={0.35}
                />
                {abnormalPoints.map((point, index) => (
                  <ReferenceDot
                    key={`hr-dev-${index}-${point.label}`}
                    x={point.label}
                    y={point.bpm}
                    r={4.5}
                    fill="var(--status-danger)"
                    stroke="var(--card)"
                    strokeWidth={2}
                  />
                ))}
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={false}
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
                />
                <Line
                  type="linear"
                  dataKey="bpm"
                  name="Rhythm (bpm)"
                  stroke="var(--foreground)"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: "var(--foreground)" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
