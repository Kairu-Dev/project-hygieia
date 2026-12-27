"use client";

import { useRouter } from "next/navigation";
import React, { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Ban, Check } from "lucide-react";

import { Textarea } from "./ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { appointmentAction } from "@/app/actions/appointment";

import { CheckCircle, XCircle } from "@phosphor-icons/react";


interface ActionsProps {
  type: "approve" | "cancel";
  id: string | number;
  disabled: boolean;
}

export const AppointmentActionDialog = ({
  type,
  id,
  disabled,
}: ActionsProps) => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [reason, setReason] = useState("");
  const router = useRouter();

  const handleAction = async () => {
    if (type === "cancel" && !reason.trim()) {
      toast.error("Please provide a reason for cancellation (e.g., scheduling conflict, personal emergency, or change of plans).");
      return;
    }

    try {
      setIsLoading(true);
      const newReason =
        reason.trim() ||
        `Appointment has been ${
          type === "approve" ? "scheduled" : "cancelled"
        } on ${new Date()}`;

      const resp = await appointmentAction(
        id,
        type === "approve" ? "SCHEDULED" : "CANCELLED",
        newReason
      );

      if (resp.success) {
        toast.success(resp.msg);
        setReason("");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(resp.msg || "Failed to update appointment status.");
      }
    } catch {
      toast.error("Something went wrong. Try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild disabled={!disabled}>
        {type === "approve" ? (
          <Button size="sm" variant="ghost" className="w-full justify-start">
            <Check className="mr-2 h-4 w-4 text-status-success" aria-hidden="true" />
            Approve
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Ban className="mr-2 h-4 w-4" aria-hidden="true" />
            Cancel
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-sm">
        <div className="flex flex-col items-center justify-center py-2 text-center">
          <DialogTitle className="flex flex-col items-center gap-3">
            {type === "approve" ? (
              <div className="rounded-full bg-status-success-subtle p-3 text-status-success-foreground">
                <CheckCircle className="h-7 w-7" weight="duotone" aria-hidden="true" />
              </div>
            ) : (
              <div className="rounded-full bg-status-danger-subtle p-3 text-status-danger-foreground">
                <XCircle className="h-7 w-7" weight="duotone" aria-hidden="true" />
              </div>
            )}
            <span className="text-lg font-semibold text-foreground">
              Appointment {type === "approve" ? "Confirmation" : "Cancellation"}
            </span>
          </DialogTitle>

          <DialogDescription className="mt-2 text-sm text-muted-foreground">
            {type === "approve"
              ? "Confirm this appointment to schedule it with the patient."
              : "Are you sure you want to cancel this appointment?"}
          </DialogDescription>

          {type === "cancel" && (
            <Textarea
              disabled={isLoading}
              className="mt-4 w-full"
              placeholder="Cancellation reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}

          <div className="mt-6 flex items-center justify-center gap-3">
            <DialogClose asChild>
              <Button variant="outline" size="sm">
                No
              </Button>
            </DialogClose>
            <Button
              disabled={isLoading}
              onClick={() => handleAction()}
              variant={type === "approve" ? "default" : "destructive"}
              size="sm"
            >
              {isLoading
                ? "Processing..."
                : type === "approve"
                  ? "Yes, Approve"
                  : "Yes, Cancel"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};