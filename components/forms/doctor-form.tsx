"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { Plus } from "lucide-react";
import { Form } from "../ui/form";
import { CustomInput, SwitchInput } from "../custom-input";

import { Label } from "../ui/label";
import { toast } from "sonner";
import { DoctorSchema } from "@/lib/validation";
import { createNewDoctor, sendWelcomeDoctorEmailAction } from "@/app/actions/admin-action";
import { SPECIALIZATION } from "@/utils/setting";
 /* eslint-disable */


const TYPES = [
  { label: "Full-Time", value: "FULL" },
  { label: "Part-Time", value: "PART" },
];

const WORKING_DAYS = [
  { label: "Sunday", value: "sunday" },
  { label: "Monday", value: "monday" },
  { label: "Tuesday", value: "tuesday" },
  { label: "Wednesday", value: "wednesday" },
  { label: "Thursday", value: "thursday" },
  { label: "Friday", value: "friday" },
  { label: "Saturday", value: "saturday" },
];

type Day = {
  day: string;
  start_time?: string;
  close_time?: string;
};

export const DoctorForm = () => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const [workSchedule, setWorkSchedule] = useState<Day[]>([]);

  const form = useForm<z.infer<typeof DoctorSchema>>({
    resolver: zodResolver(DoctorSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      specialization: "",
      address: "",
      type: "FULL",
      department: "",
      img: "",
      password: "",
      license_number: "",
    },
  });

  

  const handleSubmit = async (values: z.infer<typeof DoctorSchema>) => {
    try {
      if (workSchedule.length === 0) {
        toast.error("Please select work schedule");
        return;
      }
  
      setIsLoading(true);
      const resp = await createNewDoctor({
        ...values,
        work_schedule: workSchedule,
      });
  
      if (resp.success) {
        toast.success("Doctor added successfully!");
        
        // Send welcome email to the doctor using server action
        try {
          const emailResult = await sendWelcomeDoctorEmailAction(values.email, {
            doctorName: values.name,
            doctorEmail: values.email,
            password: values.password!,
            adminName: "System Administrator", // You can get this from your auth context or make it dynamic
            specialization: values.specialization,
            department: values.department,
            licenseNumber: values.license_number,
            workSchedule: workSchedule,
          });
  
          if (emailResult.success) {
            toast.success("Welcome email sent to doctor successfully!");
          } else {
            toast.error("Doctor added but failed to send welcome email");
            console.error("Email error:", emailResult.error);
          }
        } catch (emailError) {
          console.error("Failed to send welcome email:", emailError);
          toast.error("Doctor added but failed to send welcome email");
        }
  
        setWorkSchedule([]);
        form.reset();
        router.refresh();
      } else if (resp.error) {
        toast.error(resp.message);
      }
    } catch (error) {
      console.log(error);
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedSpecialization = form.watch("specialization");

  useEffect(() => {
    if (selectedSpecialization) {
      const department = SPECIALIZATION.find(
        (el) => el.value === selectedSpecialization
      );

      if (department) {
        form.setValue("department", department.department);
      }
    }
  }, [selectedSpecialization]);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add Doctor
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full overflow-y-auto sm:max-w-[540px] xl:max-w-[650px]">
        <SheetHeader>
          <SheetTitle>Add New Doctor</SheetTitle>
        </SheetHeader>

        <div className="mt-5">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <div className="rounded-md border border-border bg-surface-subtle p-4">
                <CustomInput
                  type="radio"
                  selectList={TYPES}
                  control={form.control}
                  name="type"
                  label="Type"
                  placeholder=""
                  defaultValue="FULL"
                />
              </div>

              <CustomInput
                type="input"
                control={form.control}
                name="name"
                placeholder="Doctor's name"
                label="Full Name"
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <CustomInput
                  type="select"
                  control={form.control}
                  name="specialization"
                  placeholder="Select specialization"
                  label="Specialization"
                  selectList={SPECIALIZATION}
                />
                <CustomInput
                  type="input"
                  control={form.control}
                  name="department"
                  placeholder="OPD"
                  label="Department"
                />
              </div>

              <CustomInput
                type="input"
                control={form.control}
                name="license_number"
                placeholder="License Number"
                label="License Number"
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="email"
                  placeholder="john@example.com"
                  label="Email Address"
                />
                <CustomInput
                  type="phone_input"
                  control={form.control}
                  name="phone"
                  placeholder="9225600735"
                  label="Contact Number"
                />
              </div>

              <CustomInput
                type="input"
                control={form.control}
                name="address"
                placeholder="1479 Street, Apt 1839-G, NY"
                label="Address"
              />

              <CustomInput
                type="input"
                control={form.control}
                name="password"
                placeholder=""
                label="Password"
                inputType="password"
              />

              <div className="rounded-md border border-border bg-surface-subtle p-4">
                <Label className="mb-2 block text-sm font-medium text-foreground">
                  Working Days
                </Label>
                <SwitchInput data={WORKING_DAYS} setWorkSchedule={setWorkSchedule} />
              </div>

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? "Processing..." : "Submit"}
              </Button>
            </form>
          </Form>
        </div>
      </SheetContent>
    </Sheet>
  );
};
