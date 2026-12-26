import type { ClinicalSeverity, LabRangeIndicator } from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LabRangeIndicatorsProps {
  indicators: LabRangeIndicator[];
}

const BADGE_STYLE: Record<ClinicalSeverity, string> = {
  normal: "bg-status-success-subtle text-status-success-foreground",
  warning: "bg-status-warning-subtle text-status-warning-foreground",
  danger: "bg-status-danger-subtle text-status-danger-foreground",
  unknown: "bg-muted text-muted-foreground",
};

const SEGMENTS = [10, 22, 34, 46, 58, 70, 82, 94];

export function LabRangeIndicators({ indicators }: LabRangeIndicatorsProps) {
  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Lab Indicators</CardTitle>
        <p className="text-xs text-muted-foreground">
          Recent lab panels mapped against clinical reference ranges
        </p>
      </CardHeader>

      <CardContent>
        {indicators.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-subtle p-5 text-center text-sm text-muted-foreground">
            No lab results recorded yet. Ordered laboratory tests will appear here once completed.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-12 border-b border-border pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="col-span-5">Variable</span>
              <span className="col-span-7 text-right">Value / Norm</span>
            </div>

            <div className="divide-y divide-border">
              {indicators.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 items-center gap-2 py-2.5 sm:grid-cols-12"
                >
                  <div className="min-w-0 sm:col-span-5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </p>
                    <p className="font-clinical text-[11px] text-muted-foreground">
                      {item.testDate}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-7 sm:items-end">
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <span
                        className={cn(
                          "font-clinical text-sm font-semibold",
                          item.isOutOfRange
                            ? "text-status-danger-foreground"
                            : "text-primary"
                        )}
                      >
                        {item.valueDisplay}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {item.normDisplay}
                      </span>
                      <span
                        className={cn(
                          "status-badge px-2 py-0.5 text-[11px]",
                          BADGE_STYLE[item.severity]
                        )}
                      >
                        {item.statusLabel}
                      </span>
                    </div>

                    <div
                      className="relative flex h-2 w-full max-w-[220px] items-center gap-0.5"
                      aria-hidden="true"
                    >
                      {SEGMENTS.map((threshold, idx) => {
                        const active =
                          Math.abs(item.positionPercent - threshold) <= 10;
                        return (
                          <span
                            key={`${item.id}-seg-${idx}`}
                            className={cn(
                              "h-full flex-1 rounded-sm",
                              active
                                ? item.isOutOfRange
                                  ? "bg-status-danger"
                                  : "bg-primary"
                                : "bg-muted"
                            )}
                          />
                        );
                      })}
                      <span
                        className="absolute left-[62%] top-[-2px] h-3 w-0.5 bg-foreground/60"
                        title="Reference norm boundary"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
