"use client";

import React from "react";
import { PieChart, Pie, ResponsiveContainer } from "recharts";

export const RatingChart = ({
  totalRatings,
  averageRating,
}: {
  totalRatings: number;
  averageRating: number;
}) => {
  const safeAverage = Number.isFinite(averageRating) ? averageRating : 0;
  const remaining = Math.max(0, 5 - safeAverage);

  const data = [
    { name: "Positive", value: safeAverage, fill: "var(--primary)" },
    { name: "Remaining", value: remaining, fill: "var(--muted)" },
  ];

  return (
    <div className="relative h-72 rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">Ratings</h2>
      </div>

      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              dataKey="value"
              startAngle={180}
              endAngle={0}
              data={data}
              cx="50%"
              cy="62%"
              innerRadius={64}
              outerRadius={92}
              strokeWidth={0}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/4 text-center">
          <p className="font-clinical text-3xl font-semibold text-foreground">
            {safeAverage.toFixed(1)}
          </p>
          <p className="text-xs text-muted-foreground">of 5.0 max</p>
        </div>

        <div className="absolute bottom-3 right-4 text-right">
          <p className="font-clinical text-xs font-medium text-muted-foreground">
            Rated by {totalRatings} patients
          </p>
        </div>
      </div>
    </div>
  );
};