import type {
  DoseSlotState,
  PrescriptionScheduleItem,
} from "@/lib/clinical-review";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PrescriptionScheduleGridProps {
  items: PrescriptionScheduleItem[];
}

const SLOTS = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
  { key: "night", label: "Night" },
] as const;

function SlotMarker({
  state,
  slotLabel,
  medication,
}: {
  state: DoseSlotState;
  slotLabel: string;
  medication: string;
}) {
  const description =
    state === "full"
      ? `${medication}: scheduled in ${slotLabel}`
      : state === "partial"
        ? `${medication}: as-needed dose in ${slotLabel}`
        : state === "attention"
          ? `${medication}: attention needed in ${slotLabel}`
          : `${medication}: no dose in ${slotLabel}`;

  return (
    <div
      aria-label={description}
      title={description}
      className={cn(
        "flex h-8 flex-1 items-center justify-center rounded-md border text-xs font-medium",
        state === "full" &&
          "border-primary/30 bg-primary/10 text-primary",
        state === "partial" &&
          "border-status-info/30 bg-status-info-subtle text-status-info-foreground",
        state === "attention" &&
          "border-status-warning bg-status-warning-subtle text-status-warning-foreground",
        state === "none" &&
          "border-border bg-surface-subtle text-muted-foreground/50"
      )}
    >
      {state === "full" && <span aria-hidden="true">●</span>}
      {state === "partial" && <span aria-hidden="true">◐</span>}
      {state === "attention" && <span aria-hidden="true">!</span>}
      {state === "none" && <span aria-hidden="true">·</span>}
    </div>
  );
}

export function PrescriptionScheduleGrid({
  items,
}: PrescriptionScheduleGridProps) {
  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">
          24-Hour Prescription Schedule
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Daily dosing cadence across Morning, Afternoon, Evening, and Night windows
        </p>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-subtle p-5 text-center text-sm text-muted-foreground">
            No active prescriptions recorded in recent medical records.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="hidden grid-cols-12 items-center gap-2 border-b border-border pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
              <span className="col-span-5">Medication</span>
              <div className="col-span-7 grid grid-cols-4 gap-1.5 text-center">
                {SLOTS.map((slot) => (
                  <span key={slot.key}>{slot.label}</span>
                ))}
              </div>
            </div>

            <div className="divide-y divide-border">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 items-center gap-2.5 py-2.5 sm:grid-cols-12"
                >
                  <div className="min-w-0 sm:col-span-5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.medication}
                    </p>
                    <p className="font-clinical text-xs text-muted-foreground">
                      {item.dosage} · {item.frequencyLabel}
                    </p>
                  </div>

                  <div className="sm:col-span-7">
                    {item.asDirected ? (
                      <div className="flex items-center sm:justify-end">
                        <span className="status-badge bg-status-info-subtle text-status-info-foreground">
                          As Directed
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5">
                        {SLOTS.map((slot) => (
                          <div key={slot.key} className="space-y-0.5">
                            <span className="block text-center text-[10px] text-muted-foreground sm:hidden">
                              {slot.label.slice(0, 3)}
                            </span>
                            <SlotMarker
                              state={item.slots[slot.key]}
                              slotLabel={slot.label}
                              medication={item.medication}
                            />
                          </div>
                        ))}
                      </div>
                    )}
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
