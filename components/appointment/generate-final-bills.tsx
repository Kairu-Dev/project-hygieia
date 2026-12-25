"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react"; // Added useCallback
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { generateBill } from "@/app/actions/medical";

import { z } from "zod";
import { CustomInput } from "../custom-input";
import { Button } from "../ui/button";
import { CardHeader } from "../ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Form } from "../ui/form";
import { PaymentSchema } from "@/lib/validation";
 /* eslint-disable */

interface DataProps {
  id?: string | number;
  total_bill: number;
}

export const GenerateFinalBills = ({ id, total_bill }: DataProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const form = useForm<z.input<typeof PaymentSchema>, unknown, z.output<typeof PaymentSchema>>({
    resolver: zodResolver(PaymentSchema),
    defaultValues: {
      id: id?.toString() || "",
      bill_date: new Date(),
      discount: "0",
      total_amount: total_bill?.toString() || "0",
    },
  });

  // Reset form values when dialog opens or when total_bill/id changes
  useEffect(() => {
    form.reset({
      id: id?.toString() || "",
      bill_date: new Date(),
      discount: form.getValues("discount"), // Keep existing discount value
      total_amount: total_bill?.toString() || "0",
    });
  }, [total_bill, id, open]);

  // Separated form submission logic
  const handleOnSubmit = useCallback(async (values: z.infer<typeof PaymentSchema>) => {
    try {
      setIsLoading(true);
      const resp = await generateBill(values);

      if (resp.success) {
        toast.success("Patient bill generated successfully!");
        router.refresh();
        form.reset();
        setOpen(false);
      } else if (resp.error) {
        toast.error(resp.msg);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [form, router]);

  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (newOpen) {
      form.reset({
        id: id?.toString() || "",
        bill_date: new Date(),
        discount: "0",
        total_amount: total_bill?.toString() || "0",
      });
    }
    setOpen(newOpen);
  }, [form, id, total_bill]);

  const onSubmit = useCallback((e: React.FormEvent) => {
    form.handleSubmit((values) => {
      handleOnSubmit(values);
    })(e);
  }, [form, handleOnSubmit]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Generate Final Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <CardHeader className="px-0 pt-0">
          <DialogTitle>Patient Medical Bill</DialogTitle>
        </CardHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="rounded-md border border-border bg-surface-subtle p-4">
              <span className="text-xs text-muted-foreground">Total Bill</span>
              <p className="mt-0.5 font-clinical text-2xl font-semibold text-foreground">
                ₱{total_bill?.toFixed(2) || "0.00"}
              </p>
            </div>

            <CustomInput
              type="input"
              control={form.control}
              name="discount"
              placeholder="e.g., 5"
              label="Discount (%)"
            />

            <CustomInput
              type="input"
              control={form.control}
              name="bill_date"
              label="Bill Date"
              placeholder=""
              inputType="date"
            />

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? "Processing..." : "Generate Bill"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};