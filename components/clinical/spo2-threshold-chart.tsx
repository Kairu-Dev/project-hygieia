"use client";

import { Wind } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { classifySpO2, SEVERITY_BADGE_CLASS } from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SpO2ThresholdChartProps {
  average: string;
  data: {
    label: string;
    spo2: number;
  }[];
}

export function SpO2ThresholdChart({ average, data }: SpO2ThresholdChartProps) {
  const lastData = data[data.length - 1];
  const classification = classifySpO2(lastData?.spo2);
  const minSpo2 = data.reduce(
    (min, item) => Math.min(min, item.spo2),
    80
  );
  const yDomainMin = Math.max(0, Math.min(80, Math.floor(minSpo2 / 5) * 5));

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-status-info-subtle text-status-info-foreground">
            <Wind className="size-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">
              Oxygen Saturation (SpO2)
            </CardTitle>
            <p className="font-clinical text-xs text-muted-foreground">
              {lastData ? `${lastData.spo2}%` : "—"} · Avg {average || "—"}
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

      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-status-success" />
            Healthy (&gt;=95%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-status-warning" />
            Caution (90–94%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-status-danger" />
            Critical (&lt;90%)
          </span>
        </div>

        {data.length === 0 ? (
          <div className="flex h-[200px] items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle px-4 text-center text-sm text-muted-foreground">
            No oxygen saturation readings recorded yet.
          </div>
        ) : (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <ReferenceArea
                  y1={95}
                  y2={100}
                  fill="var(--status-success)"
                  fillOpacity={0.14}
                />
                <ReferenceArea
                  y1={90}
                  y2={95}
                  fill="var(--status-warning)"
                  fillOpacity={0.14}
                />
                <ReferenceArea
                  y1={yDomainMin}
                  y2={90}
                  fill="var(--status-danger)"
                  fillOpacity={0.14}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  domain={[yDomainMin, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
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
                <Area
                  type="monotone"
                  dataKey="spo2"
                  name="SpO2 (%)"
                  stroke="var(--status-info)"
                  fill="var(--status-info)"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
