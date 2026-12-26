"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, CreditCard, Calculator, Calendar } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Services } from "@prisma/client";
 /* eslint-disable */

// Import your components and utilities
import { Form } from "../ui/form";
import { CustomInput } from "../custom-input";
import { addNewBill } from "@/app/actions/medical";
import { PatientBillSchema } from "@/lib/validation";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Button } from "../ui/button";
import { CardDescription, CardHeader } from "../ui/card";
import { Separator } from "../ui/separator";

interface DataProps {
  id?: string | number;
  appId?: string | number;
  servicesData: Services[];
}

export const AddBills = ({ id, appId, servicesData }: DataProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const data = useMemo(
    () =>
      servicesData?.map((service) => ({
        value: service.id.toString(),
        label: service.service_name,
      })) ?? [],
    [servicesData]
  );

  const todayIso = () => new Date().toISOString().split("T")[0];

  const form = useForm<z.infer<typeof PatientBillSchema>>({
    resolver: zodResolver(PatientBillSchema),
    defaultValues: {
      bill_id: id !== undefined ? String(id) : "",
      service_id: undefined,
      service_date: todayIso(),
      appointment_id: String(appId),
      quantity: undefined,
      unit_cost: undefined,
      total_cost: undefined,
    },
  });

  const [open, setOpen] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      form.reset({
        bill_id: id !== undefined ? String(id) : "",
        service_id: undefined,
        service_date: todayIso(),
        appointment_id: String(appId),
        quantity: undefined,
        unit_cost: undefined,
        total_cost: undefined,
      });
    }
    setOpen(nextOpen);
  };

  const handleOnSubmit = async (values: z.infer<typeof PatientBillSchema>) => {
    try {
      setIsLoading(true);
      const resp = await addNewBill(values);

      if (resp.success) {
        toast.success("Patient bill added successfully!");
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
  };

  const selectedService = form.watch("service_id");
  const quantity = form.watch("quantity");

  useEffect(() => {
    if (!selectedService) return;
    const unitCost = servicesData.find(
      (el) => el.id === Number(selectedService)
    );
    if (!unitCost) return;

    form.setValue("unit_cost", unitCost.price.toFixed(2));
    if (quantity) {
      form.setValue(
        "total_cost",
        (Number(quantity) * unitCost.price).toFixed(2)
      );
    }
  }, [selectedService, quantity, form, servicesData]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <CardHeader className="px-0 pt-0">
          <DialogTitle>Add Patient Bill</DialogTitle>
          <CardDescription>
            Enter bill details accurately for patient billing records and reporting.
          </CardDescription>
        </CardHeader>

        <Separator />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleOnSubmit)} className="space-y-4">
            <div className="space-y-3 rounded-md border border-border bg-surface-subtle p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Service Details
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CustomInput
                  type="select"
                  control={form.control}
                  name="service_id"
                  placeholder="Select service"
                  label="Service Name"
                  selectList={data!}
                />
                <CustomInput
                  type="input"
                  control={form.control}
                  name="unit_cost"
                  placeholder="0.00"
                  label="Unit Cost"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-md border border-border bg-surface-subtle p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Quantity & Cost
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="quantity"
                  placeholder="Enter quantity"
                  label="Quantity"
                />
                <CustomInput
                  type="input"
                  control={form.control}
                  name="total_cost"
                  placeholder="0.00"
                  label="Total Cost"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-md border border-border bg-surface-subtle p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Date Info
              </h3>
              <CustomInput
                type="input"
                control={form.control}
                name="service_date"
                label="Service Date"
                placeholder=""
                inputType="date"
              />
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? "Processing..." : "Submit Bill"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};