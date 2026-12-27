"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { Trash2 } from "lucide-react";
import { Question } from "@phosphor-icons/react";
import { toast } from "sonner";
import { deleteDataById } from "@/app/actions/general";
import { ProfileImage } from "./profile-image";
import { SmallCard } from "./small-card-staff";
  /* eslint-disable */


interface ActionDialogProps {
  type: "doctor" | "staff" | "delete";
  id: string;
  data?: any;
  deleteType?: "doctor" | "staff" | "patient" | "payment" | "bill" | "service" | "auditLog";
}
export const ActionDialog = ({
  id,
  data,
  type,
  deleteType,
}: ActionDialogProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  if (type === "delete") {
    const handleDelete = async () => {
      try {
        setLoading(true);

        const res = await deleteDataById(id, deleteType!);

        if (res.success) {
          toast.success("Record deleted successfully");
          setOpen(false);
          router.refresh();
        } else {
          toast.error("Failed to delete record");
        }
      } catch {
        toast.error("Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            aria-label="Delete record"
            className="h-8 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {deleteType === "patient" && <span className="text-xs">Delete</span>}
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-sm">
          <div className="flex flex-col items-center justify-center py-2 text-center">
            <DialogTitle className="flex flex-col items-center gap-3">
              <div className="rounded-full bg-status-danger-subtle p-3 text-status-danger-foreground">
                <Question className="h-6 w-6" weight="bold" aria-hidden="true" />
              </div>
              <span className="text-lg font-semibold text-foreground">
                Delete Confirmation
              </span>
            </DialogTitle>

            <DialogDescription className="mt-2 max-w-xs text-sm text-muted-foreground">
              Are you sure you want to delete the selected record?
            </DialogDescription>

            <div className="mt-6 flex items-center justify-center gap-3">
              <DialogClose asChild>
                <Button variant="outline" size="sm">
                  Cancel
                </Button>
              </DialogClose>

              <Button
                disabled={loading}
                variant="destructive"
                size="sm"
                onClick={handleDelete}
              >
                {loading ? "Deleting..." : "Yes, Delete"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (type === "staff") {
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs">
            View
          </Button>
        </DialogTrigger>

        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogTitle className="text-base font-semibold">
            Staff Information
          </DialogTitle>

          <div className="flex items-center gap-3.5 rounded-md border border-border bg-surface-subtle p-4">
            <ProfileImage
              url={data?.img!}
              name={data?.name}
              className="flex h-14 w-14 md:flex"
              bgColor={data?.colorCode!}
              textClassName="text-lg font-semibold"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">{data?.name}</p>
              <span className="text-xs capitalize text-primary">{data?.role?.toLowerCase()}</span>
              <span className="mt-1.5 block w-fit rounded-full bg-status-success-subtle px-2 py-0.5 text-[11px] font-medium text-status-success-foreground">
                Full-Time
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SmallCard label="Email Address" value={data?.email} />
            <SmallCard label="Phone Number" value={data?.phone} />
            <div className="sm:col-span-2">
              <SmallCard label="Address" value={data?.address || "N/A"} />
            </div>
            <SmallCard label="Role" value={data?.role} />
            <SmallCard label="Department" value={data?.department || "N/A"} />
            <SmallCard label="License Number" value={data?.license_number || "N/A"} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  return null;
}
