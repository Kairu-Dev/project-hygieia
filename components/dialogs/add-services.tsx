"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "../ui/button";
import { CardDescription, CardHeader } from "../ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Form } from "../ui/form";

import { CustomInput } from "../custom-input";
import { ServicesSchema } from "@/lib/validation";
import { addNewService } from "@/app/actions/admin-action";

export const AddService = () => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const form = useForm<z.infer<typeof ServicesSchema>>({
    resolver: zodResolver(ServicesSchema),
    defaultValues: {
      service_name: undefined,
      price: undefined,
      description: undefined,
    },
  });

  const handleOnSubmit = async (values: z.infer<typeof ServicesSchema>) => {
    try {
      setIsLoading(true);
      const resp = await addNewService(values);

      if (resp.success) {
        toast.success("Service added successfully!");
        router.refresh();
        form.reset();
      } else if (resp.error) {
        toast.error(resp.msg);
      }
    } catch (error) {
      console.log(error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add New Service
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <CardHeader className="px-0 pt-0">
          <DialogTitle>Add New Service</DialogTitle>
          <CardDescription>
            Create hospital services with accurate names and pricing (e.g., Checkup — ₱1500).
          </CardDescription>
        </CardHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleOnSubmit)} className="space-y-4">
            <CustomInput
              type="input"
              control={form.control}
              name="service_name"
              label="Service Name"
              placeholder="e.g., General Consultation"
            />
            <CustomInput
              type="input"
              control={form.control}
              name="price"
              placeholder="e.g., 1500"
              label="Service Price"
            />
            <CustomInput
              type="textarea"
              control={form.control}
              name="description"
              placeholder="Brief service description"
              label="Service Description"
            />
            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? "Submitting..." : "Submit"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};