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
    
    export const VitalSignsSchema = z
      .object({
        patient_id: z.string(),
        medical_id: z.string(),
        body_temperature: z.coerce
          .number({
            error: "Enter recorded body temperature",
          })
          .min(30, "Temperature must be at least 30°C")
          .max(45, "Temperature must be at most 45°C"),
        heartRate: z.string({ error: "Enter recorded heartbeat rate" }),
        systolic: z.coerce
          .number({
            error: "Enter recorded systolic blood pressure",
          })
          .min(30, "Systolic BP must be at least 30 mmHg")
          .max(260, "Systolic BP must be at most 260 mmHg"),
        diastolic: z.coerce
          .number({
            error: "Enter recorded diastolic blood pressure",
          })
          .min(20, "Diastolic BP must be at least 20 mmHg")
          .max(160, "Diastolic BP must be at most 160 mmHg"),
        respiratory_rate: z.preprocess(
          (val) => (val === "" || val === null ? undefined : val),
          z.coerce
            .number()
            .min(4, "Respiratory rate must be at least 4 breaths/min")
            .max(60, "Respiratory rate must be at most 60 breaths/min")
            .optional()
        ),
        oxygen_saturation: z.preprocess(
          (val) => (val === "" || val === null ? undefined : val),
          z.coerce
            .number()
            .min(50, "SpO2 must be at least 50%")
            .max(100, "SpO2 cannot exceed 100%")
            .optional()
        ),
        weight: z.coerce
          .number({ error: "Enter recorded weight (Kg)" })
          .positive("Weight must be positive")
          .max(500, "Weight must be at most 500 kg"),
        height: z.coerce
          .number({ error: "Enter recorded height (Cm)" })
          .positive("Height must be positive")
          .max(300, "Height must be at most 300 cm"),
      })
      .refine((data) => data.systolic > data.diastolic, {
        message: "Systolic BP must be greater than diastolic BP",
        path: ["systolic"],
      });

    export const DiagnosisSchema = z.object({
      patient_id: z.string(),
      medical_id: z.string(),
      doctor_id: z.string(),
      icd10_code: z.string().trim().max(20, "ICD-10 code is too long").optional(),
      status: z.enum(["ACTIVE", "CHRONIC", "RESOLVED"]).optional(),
      symptoms: z.string({ error: "Symptoms required" }),
      diagnosis: z.string({ error: "Diagnosis required" }),
      notes: z.string().optional(),
      prescribed_medications: z.string().optional(),
      follow_up_plan: z.string().optional(),
    });

    export const TriageOverrideSchema = z.object({
      id: z.coerce.number().int().positive("Invalid appointment ID"),
      priority_level: z.enum(["NORMAL", "URGENT", "EMERGENCY"]),
      override_reason: z
        .string()
        .trim()
        .min(5, "Provide a clinical reason (at least 5 characters)")
        .max(500, "Reason must be at most 500 characters"),
    });

    export const BodyFindingSchema = z.object({
      patient_id: z.string().trim().min(1, "Patient ID is required"),
      diagnosis_id: z.preprocess(
        (val) => (val === "" || val === null ? undefined : val),
        z.coerce.number().int().positive().optional()
      ),
      label: z.string().trim().min(2, "Finding label is required").max(120),
      body_region: z.string().trim().min(2, "Body region is required").max(80),
      coord_x: z.coerce.number().finite().default(0),
      coord_y: z.coerce.number().finite().default(0),
      coord_z: z.coerce.number().finite().default(0),
      severity: z.enum(["LOW", "MODERATE", "HIGH", "CRITICAL"]).default("MODERATE"),
      status: z.enum(["ACTIVE", "CHRONIC", "RESOLVED"]).default("ACTIVE"),
      notes: z.string().trim().max(1000).optional(),
    });

    export const PrescriptionSchema = z.object({
      patient_id: z.string().trim().min(1, "Patient ID is required"),
      doctor_id: z.string().trim().min(1, "Doctor ID is required"),
      medical_id: z.coerce.number().int().positive("Medical record ID is required"),
      drug_name: z.string().trim().min(2, "Medication name is required").max(120),
      dosage: z.string().trim().min(1, "Dosage is required").max(80),
      route: z.string().trim().max(60).optional(),
      morning: z.boolean().default(false),
      afternoon: z.boolean().default(false),
      evening: z.boolean().default(false),
      night: z.boolean().default(false),
      prn: z.boolean().default(false),
      duration_days: z.preprocess(
        (val) => (val === "" || val === null ? undefined : val),
        z.coerce.number().int().positive().max(365).optional()
      ),
      instructions: z.string().trim().max(500).optional(),
      status: z.enum(["ACTIVE", "COMPLETED", "DISCONTINUED"]).default("ACTIVE"),
    });

    export const LabTestOrderSchema = z
      .object({
        record_id: z.coerce.number().int().positive("Medical record ID is required"),
        service_id: z.coerce.number().int().positive("Lab service is required"),
        test_date: z.coerce.date().optional(),
        urgency: z.enum(["STAT", "URGENT", "ROUTINE"]).default("ROUTINE"),
        notes: z.string().trim().max(1000).optional(),
        unit: z.string().trim().max(40).optional(),
        norm_min: z.preprocess(
          (val) => (val === "" || val === null ? undefined : val),
          z.coerce.number().finite().optional()
        ),
        norm_max: z.preprocess(
          (val) => (val === "" || val === null ? undefined : val),
          z.coerce.number().finite().optional()
        ),
      })
      .refine(
        (data) =>
          data.norm_min === undefined ||
          data.norm_max === undefined ||
          data.norm_max > data.norm_min,
        {
          message: "Upper norm bound must be greater than lower norm bound",
          path: ["norm_max"],
        }
      );
    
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

export const LabSpecimenStatusEnum = z.enum([
  "PENDING_COLLECTION",
  "COLLECTED",
  "PROCESSING",
  "VERIFIED",
]);

export const UpdateLabSpecimenStatusSchema = z.object({
  labTestId: z.coerce.number().int().positive("Invalid lab test ID"),
  specimenStatus: LabSpecimenStatusEnum,
});

export const VerifyLabResultSchema = z
  .object({
    labTestId: z.coerce.number().int().positive("Invalid lab test ID"),
    result: z.string().trim().min(1, "Result value is required").max(500),
    unit: z.string().trim().max(40).optional(),
    normMin: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? undefined : val),
      z.coerce.number().finite().optional()
    ),
    normMax: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? undefined : val),
      z.coerce.number().finite().optional()
    ),
    isFlagged: z.boolean().optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      data.normMin === undefined ||
      data.normMax === undefined ||
      data.normMax >= data.normMin,
    {
      message: "Upper norm bound must be greater than or equal to lower norm bound",
      path: ["normMax"],
    }
  );

export const EsoaAdjustmentSchema = z
  .object({
    paymentId: z.coerce.number().int().positive("Invalid payment ID"),
    discountType: z.enum(["NONE", "SENIOR_CITIZEN", "PWD", "CLINIC"]),
    oscaPwdId: z.string().trim().max(80).optional(),
    clinicDiscount: z.coerce.number().finite().min(0).default(0),
    philhealthAmount: z.coerce.number().finite().min(0).default(0),
    hmoProvider: z.string().trim().max(120).optional(),
    hmoLoaNumber: z.string().trim().max(80).optional(),
    hmoCoveredAmount: z.coerce.number().finite().min(0).default(0),
  })
  .refine(
    (data) => {
      if (data.discountType === "SENIOR_CITIZEN" || data.discountType === "PWD") {
        return Boolean(data.oscaPwdId && data.oscaPwdId.length >= 3);
      }
      return true;
    },
    {
      message: "OSCA / PWD ID number is required for statutory 20% VAT-exempt discount",
      path: ["oscaPwdId"],
    }
  );

export const RecordPaymentTenderSchema = z.object({
  paymentId: z.coerce.number().int().positive("Invalid payment ID"),
  method: z.enum(["CASH", "CARD", "GCASH", "MAYA", "BANK_TRANSFER"]),
  amount: z.coerce.number().finite().positive("Tender amount must be greater than zero"),
  referenceNo: z.string().trim().max(120).optional(),
});

export const AddCashierBillItemSchema = z.object({
  paymentId: z.coerce.number().int().positive("Invalid payment ID"),
  serviceId: z.coerce.number().int().positive("Select a service"),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1").max(100),
});

export const RescheduleAppointmentSchema = z.object({
  appointmentId: z.coerce.number().int().positive("Invalid appointment ID"),
  appointmentDate: z.string().trim().min(1, "Select a new date"),
  time: z.string().trim().min(1, "Select a new time"),
  note: z.string().trim().max(500).optional(),
});

 