"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Separator } from "../ui/separator";
import { ScrollArea } from "../ui/scroll-area";
import { Plus, User, Mail, Phone, MapPin, Building2, Shield, Eye, EyeOff, Stethoscope } from "lucide-react";
import { Form } from "../ui/form";
import { CustomInput } from "../custom-input";

import { toast } from "sonner";
import { StaffSchema } from "@/lib/validation";
import { createNewStaff } from "@/app/actions/admin-action";


const TYPES = [
  { label: "Nurse", value: "NURSE" },
  { label: "Laboratory", value: "LAB_TECHNICIAN", comingSoon: true },
  { label: "Physical Therapist", value: "PHYSICAL_THERAPIS", comingSoon: true },
];

const DEFAULT_DEPARTMENTS = [
  { label: "Cardiology", value: "cardiology" },
  { label: "Pulmonology", value: "pulmonology" },
  { label: "Orthopedics", value: "orthopedics" },
  { label: "Pediatrics", value: "pediatrics" },
  { label: "Radiology", value: "radiology" },
  { label: "Oncology", value: "oncology" },
  { label: "Dermatology", value: "dermatology" },
  { label: "General Surgery", value: "general_surgery" },
  { label: "Emergency", value: "emergency" },
  { label: "Urgent Care", value: "urgent_care" },
  { label: "Neurology", value: "neurology" },
  { label: "Gastroenterology", value: "gastroenterology" },
  { label: "ENT", value: "ent" },
  { label: "Endocrinology", value: "endocrinology" },
  { label: "General Practice", value: "general_practice" },
  { label: "Psychiatry", value: "psychiatry" },
  { label: "Ophthalmology", value: "ophthalmology" },
  { label: "Urology", value: "urology" },
  { label: "Gynecology", value: "gynecology" },
];


export const StaffForm = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  

  const form = useForm<z.infer<typeof StaffSchema>>({
    resolver: zodResolver(StaffSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "NURSE",
      address: "",
      department: "",
      img: "",
      password: "",
      license_number: "",
    },
  });

  

  const handleSubmit = async (values: z.infer<typeof StaffSchema>) => {
    try {
      setIsLoading(true);
      const resp = await createNewStaff(values);

      if (resp.success) {
        toast.success(
          "Staff added successfully. For security, passwords are not emailed — share the initial password securely or use Forgot Password on /sign-in."
        );
        form.reset();
        setOpen(false);
        router.refresh();
      } else if (resp.error) {
        toast.error(resp.message);
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset form when dialog closes
      form.reset();
      setShowPassword(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add New Staff
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] w-[95vw] max-w-3xl gap-0 overflow-hidden p-0">
        <div className="border-b border-border bg-surface-subtle p-5">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-md border border-border bg-primary/10 p-2 text-primary">
                <Stethoscope className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold">
                  Add New Staff Member
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Complete the form below to register a new staff member.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(90vh-96px)]">
          <div className="p-5">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
                <Card className="shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <User className="h-4 w-4 text-primary" aria-hidden="true" />
                      Staff Type
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Select the role for this staff member.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                      {TYPES.map((type) => (
                        <label
                          key={type.value}
                          className={`flex cursor-pointer items-center justify-between rounded-md border p-3 transition-colors ${
                            form.watch("role") === type.value
                              ? "border-primary bg-primary/10"
                              : "border-border bg-background hover:bg-muted/50"
                          } ${type.comingSoon ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              value={type.value}
                              {...form.register("role")}
                              disabled={type.comingSoon}
                              className="h-4 w-4 accent-primary"
                            />
                            <div>
                              <span className="text-sm font-medium text-foreground">
                                {type.label}
                              </span>
                              {type.comingSoon && (
                                <Badge variant="outline" className="mt-1 block w-fit text-[10px]">
                                  Coming Soon
                                </Badge>
                              )}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <User className="h-4 w-4 text-primary" aria-hidden="true" />
                      Personal Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <CustomInput
                      type="input"
                      control={form.control}
                      name="name"
                      placeholder="Enter full name"
                      label="Full Name"
                    />

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="relative">
                        <CustomInput
                          type="input"
                          control={form.control}
                          name="email"
                          placeholder="john.doe@hospital.com"
                          label="Email Address"
                        />
                        <Mail className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                      <div className="relative">
                        <CustomInput
                          type="phone_input"
                          control={form.control}
                          name="phone"
                          placeholder="(555) 123-4567"
                          label="Phone Number"
                        />
                        <Phone className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="relative">
                      <CustomInput
                        type="input"
                        control={form.control}
                        name="address"
                        placeholder="1234 Main Street, City"
                        label="Home Address"
                      />
                      <MapPin className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                      Professional Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-4 pt-0 lg:grid-cols-2">
                    <CustomInput
                      type="select"
                      selectList={DEFAULT_DEPARTMENTS}
                      control={form.control}
                      name="department"
                      placeholder="Choose department"
                      label="Department"
                    />
                    <CustomInput
                      type="input"
                      control={form.control}
                      name="license_number"
                      placeholder="Enter license number"
                      label="Professional License Number"
                    />
                  </CardContent>
                </Card>

                <Card className="shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
                      Account Security
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="relative">
                      <CustomInput
                        type="input"
                        control={form.control}
                        name="password"
                        placeholder="Create a secure password"
                        label="Password"
                        inputType={showPassword ? "text" : "password"}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1.5 top-7 h-7 w-7 text-muted-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Separator />

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading} className="flex-1">
                    {isLoading ? "Processing..." : "Add Staff Member"}
                  </Button>
                </div>

                <p className="text-center text-xs text-muted-foreground">
                  Passwords are not sent by email. Share the initial password securely or instruct the staff member to use Forgot Password on /sign-in.
                </p>
              </form>
            </Form>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};