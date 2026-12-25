"use client";

import { AppointmentStatus } from "@prisma/client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { useRouter } from "next/navigation";
import { appointmentAction } from "@/app/actions/appointment";

interface ActionProps {
  id: string | number;
  status: string;
}

export const AppointmentAction = ({ id, status }: ActionProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");
  const router = useRouter();

  const handleAction = async () => {
    try {
      setIsLoading(true);
      const newReason =
        reason ||
        `Appointment has been ${selected.toLowerCase()} on ${new Date()}`;

      const resp = await appointmentAction(
        id,
        selected as AppointmentStatus,
        newReason
      );

      if (resp.success) {
        toast.success(resp.msg);
        router.refresh();
      } else {
        toast.error(resp.msg);
      }
    } catch (error) {
      console.log(error);
      toast.error("Something went wrong. Try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-border bg-surface-subtle p-4">
      <h2 className="text-sm font-semibold text-foreground">Appointment Status</h2>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "PENDING", label: "Pending" },
          { key: "SCHEDULED", label: "Approve" },
          { key: "COMPLETED", label: "Completed" },
          { key: "CANCELLED", label: "Cancel" },
        ].map(({ key, label }) => (
          <Button
            key={key}
            size="sm"
            variant={selected === key ? "default" : "outline"}
            disabled={status === key || isLoading || status === "COMPLETED"}
            onClick={() => setSelected(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {selected === "CANCELLED" && (
        <Textarea
          disabled={isLoading}
          placeholder="Enter cancellation reason..."
          onChange={(e) => setReason(e.target.value)}
        />
      )}

      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-3">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to mark this appointment as{" "}
            <strong className="text-foreground">{selected}</strong>?
          </p>
          <Button disabled={isLoading} size="sm" type="button" onClick={handleAction}>
            {isLoading ? "Saving..." : "Confirm"}
          </Button>
        </div>
      )}
    </div>
  );
};