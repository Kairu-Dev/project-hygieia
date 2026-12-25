"use client";

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { ReferralStatus, ReferralUrgency } from "@prisma/client";
import { useRouter } from "next/navigation";
import { SubmitHandler, useForm } from "react-hook-form";
    /* eslint-disable */
import { Button } from "@/components/ui/button";
import { UserPlus, AlertCircle, FileHeart } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ProfileImage } from "@/components/profile-image";
import { CustomInput } from "@/components/custom-input";
import { toast } from "sonner";

// Import the server actions for client-side use
import { 
  createReferral as createReferralAction, 
  getPatientById as getPatientByIdAction, 
  getDoctorById as getDoctorByIdAction, 
  getAllDoctors as getAllDoctorsAction,
  sendReferralNotification 
} from "@/utils/services/referral-utils";
import { SPECIALIZATION } from '@/utils/setting';

// Referral Types
const REFERRAL_TYPES = [
  { label: "Consultation", value: "consultation" },
  { label: "Procedure", value: "procedure" },
  { label: "Imaging", value: "imaging" },
  { label: "Laboratory Test", value: "laboratory" },
  { label: "Therapy", value: "therapy" },
  { label: "Specialist Opinion", value: "specialist_opinion" },
];

// Urgency Types
const URGENCY_TYPES = [
  { label: "Routine", value: "ROUTINE" },
  { label: "Urgent", value: "URGENT" },
  { label: "Emergency", value: "EMERGENCY" },
];

// Default departments in case the server fetch fails
const DEFAULT_DEPARTMENTS = [
  { label: "Cardiology", value: "cardiology" },
  { label: "Pulmonology", value: "pulmonology" },
  { label: "Orthopedics", value: "orthopedics" },
  { label: "Pediatrics", value: "pediatrics" },
  { label: "Radiology", value: "radiology" },
  { label: "Oncology", value: "oncology" },
  { label: "Dermatology", value: "dermatology" },
  { label: "General Surgery", value: "general_surgery" },
  // ADDED - Missing from original DEFAULT_DEPARTMENTS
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


export const ReferralForm = ({
  patientId,
  doctorId
}: {
  patientId: string;
  doctorId: string;
}) => {
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [externalReferral, setExternalReferral] = useState(false);
  const [patient, setPatient] = useState<any>(null);
  const [currentDoctor, setCurrentDoctor] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  

  // Debug the props
  useEffect(() => {
    console.log("ReferralForm received patientId:", patientId);
    console.log("ReferralForm received doctorId:", doctorId);
  }, [patientId, doctorId]);

  

  // Fetch data when component mounts
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
  
        // Validate inputs before making API calls
        if (!patientId || typeof patientId !== 'string' || patientId.trim() === '') {
          throw new Error("Invalid patient ID provided");
        }
        
        if (!doctorId || typeof doctorId !== 'string' || doctorId.trim() === '') {
          throw new Error("Invalid doctor ID provided");
        }
      
        // Use the server actions to fetch data - REMOVED departmentsResponse
        const [patientResponse, doctorResponse, doctorsResponse] = await Promise.all([
          getPatientByIdAction(patientId.trim()),
          getDoctorByIdAction(doctorId.trim()),
          getAllDoctorsAction()
        ]);
      
        if (patientResponse.success) {
          setPatient(patientResponse.data);
        } else {
          console.error("Failed to load patient data:", patientResponse.message);
          toast.error(`Failed to load patient data: ${patientResponse.message}`);
          setError(`Patient error: ${patientResponse.message}`);
        }
        
        if (doctorResponse.success) {
          setCurrentDoctor(doctorResponse.data);
        } else {
          console.error("Failed to load doctor data:", doctorResponse.message);
          toast.error(`Failed to load doctor data: ${doctorResponse.message}`);
          setError((prev) => `${prev ? prev + '; ' : ''}Doctor error: ${doctorResponse.message}`);
        }
        
        if (doctorsResponse.success && doctorsResponse.data) {
          setDoctors(doctorsResponse.data);
        } else {
          console.error("Failed to load doctors list:", doctorsResponse.message);
          toast.error(`Failed to load doctors list: ${doctorsResponse.message}`);
          setDoctors([]);
        }
        
        // Set departments directly from SPECIALIZATION array
        const uniqueDepartments = [...new Set(SPECIALIZATION.map(spec => spec.department))];
        const departmentOptions = uniqueDepartments.map(department => ({
          label: department,
          value: department.toLowerCase().replace(/\s+/g, '_')
        }));
        setDepartments(departmentOptions);
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
        console.error("Error loading data:", errorMessage);
        toast.error(`Failed to load required data: ${errorMessage}`);
        setError(errorMessage);
        setDoctors([]);
      } finally {
        setLoading(false);
      }
    };
  
    fetchData();
  }, [patientId, doctorId]);
  
    const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...';
  
    const form = useForm({
      defaultValues: {
        referring_doctor_id: doctorId,
        referred_department: "",
        referral_type: "",
        reason_for_referral: "",
        status: ReferralStatus.PENDING,
        urgency: ReferralUrgency.ROUTINE,
        // Add all additional fields you're using in the form
        referred_to_doctor_id: undefined as string | undefined,
        external_doctor_name: undefined as string | undefined,
        external_facility: undefined as string | undefined,
        external_contact: undefined as string | undefined,
        diagnosis: undefined as string | undefined,
        symptoms: undefined as string | undefined,
        clinical_notes: undefined as string | undefined,
        medical_history: undefined as string | undefined,
        current_medications: undefined as string | undefined, 
        allergies: undefined as string | undefined,
        test_results: undefined as string | undefined,
        follow_up_instructions: undefined as string | undefined,
        follow_up_date: undefined as string | undefined,
        insurance_details: undefined as string | undefined,
        authorization_number: undefined as string | undefined,
        special_instructions: undefined as string | undefined
      }
    });
  
 // Modified onSubmit function to generate a new referral number before submission
 const onSubmit: SubmitHandler<any> = async (values) => {
  try {
    setIsSubmitting(true);
    
    // Validate patientId before submitting
    if (!patientId || typeof patientId !== 'string' || patientId.trim() === '') {
      throw new Error("Valid patient ID is required");
    }
    
    // Generate a new unique referral number at submission time
    const uniqueReferralNumber = `REF-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
    
    // Add patient_id and new referral number to the form data
    const referralData = {
      ...values,
      referral_number: uniqueReferralNumber,
      patient_id: patientId.trim()
    };
    
    // Use the createReferral utility function
    const result = await createReferralAction(referralData);
    
    if (result.success) {
      // Send referral email to patient
      if (patient?.email) {
        const referredDoctor = externalReferral 
          ? values.external_doctor_name 
          : doctors.find(doc => doc.id === values.referred_to_doctor_id)?.name || 'Specialist';
        
        const emailNotificationData = {
          patientEmail: patient.email,
          patientName: `${patient.first_name} ${patient.last_name}`,
          referringDoctorName: currentDoctor?.name || 'Your Doctor',
          referredDoctorName: referredDoctor,
          referredDepartment: departments.find(dept => dept.value === values.referred_department)?.label || values.referred_department,
          referralType: REFERRAL_TYPES.find(type => type.value === values.referral_type)?.label || values.referral_type,
          urgency: URGENCY_TYPES.find(urgency => urgency.value === values.urgency)?.label || values.urgency,
          reasonForReferral: values.reason_for_referral,
          referralNumber: uniqueReferralNumber,
          appointmentInstructions: externalReferral 
            ? `Please contact ${values.external_facility || 'the external facility'} at ${values.external_contact || 'the provided contact information'} to schedule your appointment.`
            : undefined
        };

        try {
          await sendReferralNotification(emailNotificationData);
          toast.success("Referral created and notification email sent successfully!");
        } catch (emailError) {
          console.error("Failed to send referral email:", emailError);
          toast.success("Referral created successfully, but email notification failed to send.");
        }
      } else {
        toast.success("Referral created successfully!");
      }
      
      form.reset();
      router.refresh();
    } else {
      toast.error(result.message || "Failed to create referral");
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Something went wrong";
    console.error(errorMessage);
    toast.error(`Error: ${errorMessage}`);
  } finally {
    setIsSubmitting(false);
  }
};

    const toggleExternalReferral = () => {
      setExternalReferral(!externalReferral);
      // Clear the related fields when toggling
      if (!externalReferral) {
        form.setValue("referred_to_doctor_id", undefined);
      } else {
        form.setValue("external_doctor_name", undefined);
        form.setValue("external_facility", undefined);
        form.setValue("external_contact", undefined);
      }
    };
    //dOESNT HAVE DESIGN YET
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button size="sm" variant="outline" className="gap-1.5">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create Referral
          </Button>
        </DialogTrigger>

        <DialogContent className="max-h-[90vh] max-w-2xl overflow-hidden p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <div className="flex flex-col items-center gap-3">
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-primary" />
                <span className="text-sm text-muted-foreground">Loading patient and doctor data...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <AlertCircle className="mb-3 h-10 w-10 text-destructive" aria-hidden="true" />
              <h3 className="mb-1 text-base font-semibold text-foreground">Error Loading Data</h3>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          ) : (
            <div className="max-h-[85vh] overflow-y-auto p-6">
              <DialogHeader className="mb-4 border-b border-border pb-3">
                <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                  <FileHeart className="h-4 w-4 text-primary" aria-hidden="true" />
                  Create Patient Referral
                </DialogTitle>
              </DialogHeader>

              {patient && currentDoctor ? (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <div className="flex items-center gap-3 rounded-md border border-border bg-surface-subtle p-3.5">
                      <ProfileImage
                        url={patient?.img}
                        name={patientName}
                        bgColor={patient?.colorCode}
                        className="flex h-12 w-12 md:flex"
                      />
                      <div>
                        <p className="font-semibold text-foreground">{patientName}</p>
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="capitalize">{patient?.gender?.toLowerCase()}</span>
                          <span className="font-clinical">
                            DOB: {new Date(patient?.date_of_birth).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-md border border-border bg-surface-subtle p-3.5">
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Referring Physician
                      </h3>
                      <div className="flex items-center gap-3">
                        <ProfileImage
                          url={currentDoctor?.img}
                          name={currentDoctor?.name}
                          bgColor={currentDoctor?.colorCode}
                          className="h-9 w-9"
                        />
                        <div>
                          <p className="text-sm font-medium text-foreground">{currentDoctor?.name}</p>
                          <p className="text-xs text-muted-foreground">{currentDoctor?.specialization}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 rounded-md border border-border p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Referral Information
                      </h3>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <CustomInput
                          type="select"
                          selectList={REFERRAL_TYPES}
                          control={form.control}
                          name="referral_type"
                          label="Referral Type"
                          placeholder="Select referral type"
                        />
                        <CustomInput
                          type="select"
                          selectList={URGENCY_TYPES}
                          control={form.control}
                          name="urgency"
                          label="Urgency Level"
                          placeholder="Select urgency"
                        />
                      </div>

                      <CustomInput
                        type="select"
                        selectList={departments}
                        control={form.control}
                        name="referred_department"
                        label="Department"
                        placeholder="Select department"
                      />

                      <div className="flex items-center">
                        <Button
                          type="button"
                          variant={externalReferral ? "outline" : "default"}
                          size="sm"
                          className="rounded-r-none"
                          onClick={() => externalReferral && toggleExternalReferral()}
                        >
                          Internal Referral
                        </Button>
                        <Button
                          type="button"
                          variant={!externalReferral ? "outline" : "default"}
                          size="sm"
                          className="rounded-l-none"
                          onClick={() => !externalReferral && toggleExternalReferral()}
                        >
                          External Referral
                        </Button>
                      </div>

                      {externalReferral ? (
                        <div className="space-y-3">
                          <CustomInput
                            type="input"
                            control={form.control}
                            name="external_doctor_name"
                            label="External Doctor Name"
                            placeholder="Enter doctor's name"
                          />
                          <CustomInput
                            type="input"
                            control={form.control}
                            name="external_facility"
                            label="External Facility/Hospital"
                            placeholder="Enter facility name"
                          />
                          <CustomInput
                            type="input"
                            control={form.control}
                            name="external_contact"
                            label="Contact Information"
                            placeholder="Enter contact details"
                          />
                        </div>
                      ) : (
                        <FormField
                          control={form.control}
                          name="referred_to_doctor_id"
                          render={({ field }) => {
                            const [selectedDept, setSelectedDept] = useState(form.getValues("referred_department"));
                            const watchedDepartment = form.watch("referred_department");

                            useEffect(() => {
                              if (watchedDepartment !== selectedDept) {
                                setSelectedDept(watchedDepartment);
                                if (field.value) {
                                  setTimeout(() => {
                                    form.setValue('referred_to_doctor_id', undefined);
                                  }, 0);
                                }
                              }
                            }, [watchedDepartment, selectedDept, field.value]);

                            const filteredDoctors = doctors
                              .filter(doc => doc.id !== currentDoctor.id)
                              .filter(doc => {
                                if (!selectedDept) return true;
                                const selectedDeptObj = departments.find(dept => dept.value === selectedDept);
                                const selectedDeptName = selectedDeptObj?.label || "";
                                const doctorSpecLower = doc.specialization?.toLowerCase();
                                const doctorSpecObj = SPECIALIZATION.find(spec => spec.value === doctorSpecLower);
                                return doctorSpecObj?.department === selectedDeptName;
                              });

                            return (
                              <FormItem>
                                <FormLabel>Referred To Doctor</FormLabel>
                                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-border bg-surface-subtle p-2 sm:grid-cols-2">
                                  {selectedDept && filteredDoctors.length === 0 ? (
                                    <div className="col-span-2 py-6 text-center text-xs text-muted-foreground">
                                      No doctors available in this department
                                    </div>
                                  ) : (
                                    filteredDoctors.map((doctor) => (
                                      <div
                                        key={doctor.id}
                                        className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 transition-colors ${
                                          field.value === doctor.id
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border bg-card hover:bg-muted/60'
                                        }`}
                                        onClick={() => form.setValue('referred_to_doctor_id', doctor.id)}
                                      >
                                        <ProfileImage
                                          url={doctor?.img}
                                          name={doctor?.name}
                                          bgColor={doctor?.colorCode}
                                          className="h-8 w-8"
                                        />
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-medium text-foreground">{doctor.name}</p>
                                          <p className="truncate text-xs text-muted-foreground">{doctor.specialization}</p>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                      )}
                    </div>

                    <div className="space-y-4 rounded-md border border-border p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Clinical Information
                      </h3>
                      <CustomInput
                        type="textarea"
                        control={form.control}
                        name="reason_for_referral"
                        label="Reason for Referral"
                        placeholder="Describe the primary reason for this referral"
                      />
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <CustomInput
                          type="input"
                          control={form.control}
                          name="diagnosis"
                          label="Diagnosis (if known)"
                          placeholder="Enter current diagnosis"
                        />
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="symptoms"
                          label="Current Symptoms"
                          placeholder="Describe current symptoms"
                        />
                      </div>
                      <CustomInput
                        type="textarea"
                        control={form.control}
                        name="clinical_notes"
                        label="Clinical Notes"
                        placeholder="Enter relevant clinical notes"
                      />
                    </div>

                    <div className="space-y-4 rounded-md border border-border p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Additional Information
                      </h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="medical_history"
                          label="Relevant Medical History"
                          placeholder="Enter relevant history"
                        />
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="current_medications"
                          label="Current Medications"
                          placeholder="List current medications"
                        />
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="allergies"
                          label="Allergies"
                          placeholder="List known allergies"
                        />
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="test_results"
                          label="Relevant Test Results"
                          placeholder="Enter test results"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 rounded-md border border-border p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Follow-up & Administrative Details
                      </h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <CustomInput
                          type="textarea"
                          control={form.control}
                          name="follow_up_instructions"
                          label="Follow-up Instructions"
                          placeholder="Enter any follow-up instructions"
                        />
                        <CustomInput
                          type="input"
                          control={form.control}
                          name="follow_up_date"
                          label="Follow-up Date (if applicable)"
                          inputType="date"
                        />
                        <CustomInput
                          type="input"
                          control={form.control}
                          name="insurance_details"
                          label="Insurance Details"
                          placeholder="Enter insurance information"
                        />
                        <CustomInput
                          type="input"
                          control={form.control}
                          name="authorization_number"
                          label="Authorization Number"
                          placeholder="Enter authorization number"
                        />
                      </div>
                      <CustomInput
                        type="textarea"
                        control={form.control}
                        name="special_instructions"
                        label="Special Instructions"
                        placeholder="Enter any special instructions"
                      />
                    </div>

                    <Button
                      disabled={isSubmitting || !form.formState.isValid}
                      type="submit"
                      className="w-full"
                    >
                      {isSubmitting ? "Creating Referral..." : "Submit Referral"}
                    </Button>
                  </form>
                </Form>
              ) : (
                <p className="py-6 text-center text-sm text-destructive">
                  Could not load required data. Please try again later.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
};
export default ReferralForm;