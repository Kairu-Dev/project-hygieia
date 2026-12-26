import { z } from "zod";

export const PatientFormSchema = z.object({
    first_name: z
    .string()
    .trim()
    .min(2, "First Name must be at least 2 characters")
    .max(50, "First Name must be at most 50 characters"),
    
    last_name: z
    .string()
    .trim()
    .min(2, "Last Name must be at least 2 characters")
    .max(50, "Last Name must be at most 50 characters"),

    date_of_birth: z.coerce.date({ error: "Please enter a valid date of birth" }),

    gender: z.enum(["MALE", "FEMALE"], { error: "Gender is required" }),
    email: z.email({ error: "Invalid email address" }),
    phone: z
    .string()
    .min(1, "Phone number is required")
    .refine((phone) => {
      // Allow only digits, spaces, hyphens, parentheses, and plus sign
      const validChars = /^[\d\s\-\(\)\+]+$/.test(phone);
      if (!validChars) return false;
      
      const digitsOnly = phone.replace(/\D/g, '');
      return digitsOnly.length >= 7 && digitsOnly.length <= 15;
    }, "Please enter a valid phone number"),
    address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address must be at most 500 characters"),
    marital_status: z.enum(
        ["married", "single", "divorced", "widowed", "separated"],
        { error: "Marital status is required." }
      ),
      emergency_contact_name: z
        .string()
        .min(2, "Emergency contact name is required.")
        .max(50, "Emergency contact must be at most 50 characters"),
        emergency_contact_number: z
        .string()
        .refine(
          (phone) => {
            // Remove all non-digit characters
            const digitsOnly = phone.replace(/\D/g, '');
            // Check if the resulting string has 10-15 digits
            return /^\d{10,15}$/.test(digitsOnly);
          },
          { error: "Please enter a valid emergency contact number" }
        )
        .transform((phone) => {
          // Normalize format by removing non-digits for storage
          const digitsOnly = phone.replace(/\D/g, '');
          // Format with + prefix if not already present
          return phone.startsWith('+') ? phone : `+${digitsOnly}`;
        }),
      relation: z.enum(["mother", "father", "husband", "wife", "other"], {
        error: "Relation with contact person is required",
      }),
      blood_group: z.string().optional(),
      allergies: z.string().optional(),
      medical_conditions: z.string().optional(),
      medical_history: z.string().optional(),
      insurance_provider: z.string().optional(),
      insurance_number: z.string().optional(),
      privacy_consent: z
        .boolean()
        .default(false)
        .refine((val) => val === true, {
          error: "You must consent to privacy in order to proceed.",
        }),
      service_consent: z
        .boolean()
        .default(false)
        .refine((val) => val === true, {
          error: "You must consent to the terms of service in order to proceed.",
        }),
      medical_consent: z
        .boolean()
        .default(false)
        .refine((val) => val === true, {
          error: "You must consent to treatment in order to proceed.",
        }),
      img: z.string().optional(),
    });
    
    export const AppointmentSchema = z.object({
      doctor_id: z.string().min(1, "Select physician"),
      type: z.string().min(1, "Select type of appointment"),
      appointment_date: z.string().min(1, "Select appointment date"),
      time: z.string().min(1, "Select appointment time"),
      note: z.string().optional(),
    });
    
    export const DoctorSchema = z.object({
      name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters")
        .max(50, "Name must be at most 50 characters"),
        phone: z
    .string()
    .refine((phone) => /^\+\d{10,15}$/.test(phone), "Invalid phone number"),
      email: z.email({ error: "Invalid email address." }),
      address: z
        .string()
        .min(5, "Address must be at least 5 characters")
        .max(500, "Address must be at most 500 characters"),
      specialization: z.string().min(2, "Specialization is required."),
      license_number: z.string().min(2, "License number is required"),
      type: z.enum(["FULL", "PART"], { error: "Type is required." }),
      department: z.string().min(2, "Department is required."),
      img: z.string().optional(),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters long")
        .refine(
          (password) => {
            if (!password) return true; // Allow empty for optional field
            return (
              /[a-z]/.test(password) && // lowercase
              /[A-Z]/.test(password) && // uppercase
              /[0-9]/.test(password) && // number
              /[^a-zA-Z0-9]/.test(password) // special character
            );
          },
          {
            message: "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
          }
        )
        .optional()
        .or(z.literal("")),
    });
    
    const workingDaySchema = z.object({
      day: z.enum([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ]),
      start_time: z.string(),
      close_time: z.string(),
    });
    export const WorkingDaysSchema = z.array(workingDaySchema).optional();
    
    export const StaffSchema = z.object({
      name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters")
        .max(50, "Name must be at most 50 characters"),
      role: z.enum(["NURSE", "LAB_TECHNICIAN"], { error: "Role is required." }),
      phone: z
      .string()
      .refine((phone) => /^\+\d{10,15}$/.test(phone), "Invalid phone number"),
      email: z.email({ error: "Invalid email address." }),
      address: z
        .string()
        .min(5, "Address must be at least 5 characters")
        .max(500, "Address must be at most 500 characters"),
      license_number: z.string().optional(),
      department: z.string().optional(),
      img: z.string().optional(),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters long")
        .refine(
          (password) => {
            if (!password) return true; // Allow empty for optional field
            return (
              /[a-z]/.test(password) && // lowercase
              /[A-Z]/.test(password) && // uppercase
              /[0-9]/.test(password) && // number
              /[^a-zA-Z0-9]/.test(password) // special character
            );
          },
          {
            message: "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
          }
        )
        .optional()
        .or(z.literal("")),
    });
    
    export const VitalSignsSchema = z.object({
      patient_id: z.string(),
      medical_id: z.string(),
      body_temperature: z.coerce.number({
        error: "Enter recorded body temperature",
      }),
      heartRate: z.string({ error: "Enter recorded heartbeat rate" }),
      systolic: z.coerce.number({
        error: "Enter recorded systolic blood pressure",
      }),
      diastolic: z.coerce.number({
        error: "Enter recorded diastolic blood pressure",
      }),
      respiratory_rate: z.coerce.number().optional(),
      oxygen_saturation: z.coerce.number().optional(),
      weight: z.coerce.number({ error: "Enter recorded weight (Kg)" }),
      height: z.coerce.number({ error: "Enter recorded height (Cm)" }),
    });
    
    export const DiagnosisSchema = z.object({
      patient_id: z.string(),
      medical_id: z.string(),
      doctor_id: z.string(),
      symptoms: z.string({ error: "Symptoms required" }),
      diagnosis: z.string({ error: "Diagnosis required" }),
      notes: z.string().optional(),
      prescribed_medications: z.string().optional(),
      follow_up_plan: z.string().optional(),
    });
    
    const parseNumericString = (val: string) => {
      const trimmed = val.trim();
      if (!trimmed) return Number.NaN;
      return Number(trimmed);
    };

    export const PaymentSchema = z.object({
      id: z.string().trim().min(1, "Payment ID is required"),
      bill_date: z.coerce.date({ error: "Enter a valid billing date" }),
      discount: z
        .string({ error: "Enter a valid discount" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isFinite(n) && n >= 0 && n <= 100;
        }, "Discount must be a number between 0 and 100"),
      total_amount: z
        .string({ error: "Enter a valid total amount" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isFinite(n) && n >= 0;
        }, "Total amount must be a valid non-negative number"),
    });
    
    export const PatientBillSchema = z.object({
      bill_id: z.string(),
      service_id: z.string().trim().min(1, "Select a service"),
      service_date: z.string().trim().min(1, "Service date is required"),
      appointment_id: z.string().trim().min(1, "Appointment ID is required"),
      quantity: z
        .string({ error: "Quantity is required" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isInteger(n) && n > 0;
        }, "Quantity must be a positive whole number"),
      unit_cost: z
        .string({ error: "Unit cost is required" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isFinite(n) && n >= 0;
        }, "Unit cost must be a valid non-negative number"),
      total_cost: z
        .string({ error: "Total cost is required" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isFinite(n) && n >= 0;
        }, "Total cost must be a valid non-negative number"),
    });
    
    export const ServicesSchema = z.object({
      service_name: z
        .string({ error: "Service name is required" })
        .trim()
        .min(2, "Service name must be at least 2 characters")
        .max(100, "Service name must be at most 100 characters"),
      price: z
        .string({ error: "Service price is required" })
        .refine((val) => {
          const n = parseNumericString(val);
          return Number.isFinite(n) && n > 0;
        }, "Service price must be a positive number"),
      description: z
        .string({ error: "Service description is required" })
        .trim()
        .min(2, "Service description must be at least 2 characters")
        .max(500, "Service description must be at most 500 characters"),
    });


// Referral form validation schema
export const ReferralSchema = z.object({
  // Required fields
  referral_number: z.string().min(1, "Referral number is required"),
  referring_doctor_id: z.string().min(1, "Referring doctor is required"),
  referred_department: z.string().min(1, "Department is required"),
  referral_type: z.string().min(1, "Referral type is required"),
  reason_for_referral: z.string().min(1, "Reason for referral is required"),
  
  // Optional fields
  referred_to_doctor_id: z.string().optional(),
  external_doctor_name: z.string().optional(),
  external_facility: z.string().optional(),
  external_contact: z.string().optional(),
  diagnosis: z.string().optional(),
  symptoms: z.string().optional(),
  clinical_notes: z.string().optional(),
  medical_history: z.string().optional(),
  current_medications: z.string().optional(),
  allergies: z.string().optional(),
  test_results: z.string().optional(),
  follow_up_instructions: z.string().optional(),
  follow_up_date: z.string().optional(),
  insurance_details: z.string().optional(),
  authorization_number: z.string().optional(),
  special_instructions: z.string().optional(),
  
  // Status fields with default values
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED", "COMPLETED", "CANCELLED"]).default("PENDING"),
  urgency: z.enum(["ROUTINE", "URGENT", "EMERGENCY"]).default("ROUTINE"),
  priority_level: z.number().min(1).max(10).optional(),
})
.refine(
  // Ensure either referred_to_doctor_id or external_doctor_name is provided
  (data) => {
    return !!data.referred_to_doctor_id || !!data.external_doctor_name;
  },
  {
    message: "You must select an internal doctor or provide external doctor information",
    path: ["referred_to_doctor_id"], // Show error on this field
  }
);

 