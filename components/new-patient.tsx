"use client";

import { useUser } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Patient } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type FieldErrors, type SubmitHandler, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createNewPatient, updatePatient } from "@/app/actions/patient-action";
import { GENDER, MARITAL_STATUS, RELATION } from "@/lib/constants";
import { PatientFormSchema } from "@/lib/validation";
import { CustomInput } from "./custom-input";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Form } from "./ui/form";

interface DataProps {
  data?: Patient;
  type: "create" | "update";
}

type PatientFormInput = z.input<typeof PatientFormSchema>;
type PatientFormOutput = z.output<typeof PatientFormSchema>;

export const NewPatient = ({ data, type }: DataProps) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const hydratedRef = useRef(false);

  const userId = user?.id ?? data?.id;

  const form = useForm<PatientFormInput, unknown, PatientFormOutput>({
    resolver: zodResolver(PatientFormSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      address: "",
      date_of_birth: "",
      gender: undefined,
      marital_status: undefined,
      emergency_contact_name: "",
      emergency_contact_number: "",
      relation: undefined,
      blood_group: "",
      allergies: "",
      medical_conditions: "",
      insurance_number: "",
      insurance_provider: "",
      medical_history: "",
      privacy_consent: false,
      service_consent: false,
      medical_consent: false,
    },
  });

  useEffect(() => {
    if (hydratedRef.current) return;

    if (type === "create") {
      if (!user) return;
      hydratedRef.current = true;

      const email = user.emailAddresses?.[0]?.emailAddress || "";
      const phone = user.phoneNumbers?.[0]?.phoneNumber || "";

      if (user.firstName && !form.getValues("first_name")) {
        form.setValue("first_name", user.firstName);
      }
      if (user.lastName && !form.getValues("last_name")) {
        form.setValue("last_name", user.lastName);
      }
      if (email && !form.getValues("email")) {
        form.setValue("email", email);
      }
      if (phone && !form.getValues("phone")) {
        form.setValue("phone", phone);
      }
    } else if (type === "update" && data) {
      hydratedRef.current = true;
      const dob = data.date_of_birth
        ? new Date(data.date_of_birth).toISOString().split("T")[0]
        : "";
      const normalizedMarital = data.marital_status?.trim().toLowerCase();
      const validMarital = MARITAL_STATUS.some(
        (m) => m.value === normalizedMarital
      )
        ? (normalizedMarital as PatientFormInput["marital_status"])
        : undefined;
      const normalizedRelation = data.relation?.trim().toLowerCase();
      const validRelation = RELATION.some((r) => r.value === normalizedRelation)
        ? (normalizedRelation as PatientFormInput["relation"])
        : normalizedRelation
          ? ("other" as PatientFormInput["relation"])
          : undefined;
      form.reset({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone: data.phone,
        date_of_birth: dob,
        gender: data.gender,
        marital_status: validMarital,
        address: data.address,
        emergency_contact_name: data.emergency_contact_name,
        emergency_contact_number: data.emergency_contact_number,
        relation: validRelation,
        blood_group: data.blood_group ?? "",
        allergies: data.allergies ?? "",
        medical_conditions: data.medical_conditions ?? "",
        medical_history: data.medical_history ?? "",
        insurance_number: data.insurance_number ?? "",
        insurance_provider: data.insurance_provider ?? "",
        medical_consent: data.medical_consent,
        privacy_consent: data.privacy_consent,
        service_consent: data.service_consent,
      });
    }
  }, [type, user, data, form]);

  const onSubmit: SubmitHandler<PatientFormOutput> = async (values) => {
    if (!userId) {
      toast.error("Your session is still loading. Please try again.", {
        id: "patient-form-session",
      });
      return;
    }

    setLoading(true);
    try {
      const res =
        type === "create"
          ? await createNewPatient(values, userId)
          : await updatePatient(values, userId);

      if (res?.success) {
        toast.success(res.msg || "Patient profile saved.", {
          id: "patient-form-success",
        });
        router.push("/");
      } else {
        toast.error(
          res?.msg || "Failed to save patient profile. Please try again.",
          { id: "patient-form-error" }
        );
      }
    } catch {
      toast.error("Unable to save patient profile. Please try again.", {
        id: "patient-form-error",
      });
    } finally {
      setLoading(false);
    }
  };

  const onInvalid = (errors: FieldErrors<PatientFormInput>) => {
    const count = Object.keys(errors).length;
    toast.error(
      count === 1
        ? "Please complete the highlighted field before submitting."
        : `Please complete the ${count} highlighted fields before submitting.`,
      { id: "patient-form-invalid" }
    );

    if (typeof document !== "undefined") {
      const firstInvalid = document.querySelector<HTMLElement>(
        '[aria-invalid="true"]'
      );
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid.focus({ preventScroll: true });
      }
    }
  };

  return (
    <Card className="w-full max-w-6xl p-2 shadow-none sm:p-4">
      <CardHeader>
        <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
          Patient Registration
        </CardTitle>
        <CardDescription>
          Let us know more about yourself. Please provide the required
          information to help us coordinate your care.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit, onInvalid)}
            className="flex-1 space-y-6"
            noValidate
          >
            <section className="space-y-4">
              <h2 className="sub-header">Personal Information</h2>

              <div className="flex flex-col items-start gap-4 lg:flex-row">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="first_name"
                  placeholder="e.g., Maria"
                  label="First Name"
                />

                <CustomInput
                  type="input"
                  control={form.control}
                  name="last_name"
                  placeholder="e.g., Santos"
                  label="Last Name"
                />
              </div>

              <div className="flex flex-col items-start gap-4 lg:flex-row">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="email"
                  inputType="email"
                  placeholder="e.g., maria.santos@email.com"
                  label="Email Address"
                />

                <CustomInput
                  type="phone_input"
                  control={form.control}
                  name="phone"
                  placeholder="e.g., +63 917 123 4567"
                  label="Contact Number"
                />
              </div>

              <div className="flex flex-col items-start gap-4 lg:flex-row">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="date_of_birth"
                  placeholder="YYYY-MM-DD"
                  label="Date of Birth"
                  inputType="date"
                />

                <CustomInput
                  type="select"
                  control={form.control}
                  name="gender"
                  placeholder="Select gender"
                  label="Gender"
                  selectList={GENDER}
                />
              </div>

              <div className="flex flex-col items-start gap-4 lg:flex-row">
                <CustomInput
                  type="select"
                  control={form.control}
                  name="marital_status"
                  placeholder="Select marital status"
                  label="Marital Status"
                  selectList={MARITAL_STATUS}
                />

                <CustomInput
                  type="input"
                  control={form.control}
                  name="address"
                  placeholder="e.g., 123 Rizal Street, Manila, Philippines"
                  label="Address"
                />
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="sub-header">Family Information</h2>

              <div className="space-y-4">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="emergency_contact_name"
                  placeholder="e.g., Juan Santos"
                  label="Emergency contact name"
                />
                <CustomInput
                  type="phone_input"
                  control={form.control}
                  name="emergency_contact_number"
                  placeholder="e.g., +63 917 987 6543"
                  label="Emergency contact"
                />
                <CustomInput
                  type="select"
                  control={form.control}
                  name="relation"
                  placeholder="Select relationship"
                  label="Relation"
                  selectList={RELATION}
                />
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="sub-header">Medical Information</h2>

              <div className="space-y-4">
                <CustomInput
                  type="input"
                  control={form.control}
                  name="blood_group"
                  placeholder="e.g., O+"
                  label="Blood group"
                />

                <CustomInput
                  type="input"
                  control={form.control}
                  name="allergies"
                  placeholder="e.g., Penicillin, Peanuts"
                  label="Allergies"
                />

                <CustomInput
                  type="input"
                  control={form.control}
                  name="medical_conditions"
                  placeholder="e.g., Asthma, Hypertension"
                  label="Medical conditions"
                />

                <CustomInput
                  type="input"
                  control={form.control}
                  name="medical_history"
                  placeholder="e.g., Appendectomy (2021)"
                  label="Medical history"
                />
              </div>
            </section>

            <div className="flex flex-col items-start gap-4 lg:flex-row">
              <CustomInput
                type="input"
                control={form.control}
                name="insurance_provider"
                placeholder="e.g., PhilHealth, Maxicare"
                label="Insurance provider"
              />

              <CustomInput
                type="input"
                control={form.control}
                name="insurance_number"
                placeholder="e.g., PH-1234-5678-9012"
                label="Insurance number"
              />
            </div>

            {type !== "update" && (
              <section className="space-y-4">
                <h2 className="sub-header">Privacy &amp; Consent</h2>

                <div className="space-y-4">
                  <CustomInput
                    name="privacy_consent"
                    label="Privacy Policy Agreement"
                    placeholder="I consent to the collection, storage, and use of my personal and health information as outlined in the Privacy Policy. I understand how my data will be used, who it may be shared with, and my rights regarding access, correction, and deletion of my data."
                    type="checkbox"
                    control={form.control}
                  />

                  <CustomInput
                    control={form.control}
                    type="checkbox"
                    name="service_consent"
                    label="Terms of Service Agreement"
                    placeholder="I agree to the Terms of Service, including my responsibilities as a user of this healthcare management system, the limitations of liability, and the dispute resolution process. I understand that continued use of this service is contingent upon my adherence to these terms."
                  />

                  <CustomInput
                    control={form.control}
                    type="checkbox"
                    name="medical_consent"
                    label="Informed Consent for Medical Treatment"
                    placeholder="I provide informed consent to receive medical treatment and services through this healthcare management system. I acknowledge that I have been informed of the nature, risks, benefits, and alternatives to the proposed treatments and that I have the right to ask questions and receive further information before proceeding."
                  />
                </div>
              </section>
            )}

            <Button disabled={loading} type="submit" className="min-h-[44px] w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                  {type === "create" ? "Submitting..." : "Updating..."}
                </>
              ) : type === "create" ? (
                "Submit"
              ) : (
                "Update"
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};
