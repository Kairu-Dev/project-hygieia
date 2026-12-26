import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { AppointmentStatus, Gender, JOBTYPE, PriorityLevel, PrismaClient, Role, Status } from "@prisma/client";
import { Pool } from "pg";

function normalizePostgresConnectionString(url?: string): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    const sslmode = parsed.searchParams.get("sslmode");
    if (
      sslmode === "require" ||
      sslmode === "prefer" ||
      sslmode === "verify-ca"
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

const pool = new Pool({
  connectionString: normalizePostgresConnectionString(process.env.DATABASE_URL),
  connectionTimeoutMillis: 10000,
});
const adapter = new PrismaPg(pool, { disposeExternalPool: true });
const prisma = new PrismaClient({ adapter });

const COLORS = [
  "#0f766e",
  "#1d4ed8",
  "#4338ca",
  "#0369a1",
  "#047857",
  "#b45309",
  "#7c3aed",
  "#be123c",
];

const DEPARTMENTS = [
  "Cardiology",
  "Internal Medicine",
  "Pediatrics",
  "Emergency Medicine",
  "Orthopedics",
  "Neurology",
  "Obstetrics & Gynecology",
  "General Surgery",
  "Dermatology",
  "Family Medicine",
];

const SPECIALIZATIONS = [
  "Interventional Cardiologist",
  "Internist",
  "Pediatrician",
  "Emergency Physician",
  "Orthopedic Surgeon",
  "Neurologist",
  "OB-GYN Specialist",
  "General Surgeon",
  "Dermatologist",
  "Family Physician",
];

const DOCTOR_NAMES = [
  "Dr. Elena Reyes",
  "Dr. Marco Villanueva",
  "Dr. Clarissa Mendoza",
  "Dr. Rafael Santos",
  "Dr. Sofia Bautista",
  "Dr. Gabriel Cruz",
  "Dr. Patricia Lim",
  "Dr. Adrian Torres",
  "Dr. Bianca Navarro",
  "Dr. Daniel Ocampo",
  "Dr. Lorenzo Pascual",
  "Dr. Camille Domingo",
  "Dr. Mateo Soriano",
  "Dr. Katrina Velasco",
  "Dr. Nathan Aquino",
  "Dr. Isabelle Ramos",
  "Dr. Paolo Mendoza",
  "Dr. Andrea Salazar",
  "Dr. Miguel Castillo",
  "Dr. Hannah Flores",
];

const NURSE_NAMES = [
  "Maria Theresa Aquino",
  "Jessa Mae Flores",
  "Carlo Miguel Ramos",
  "Aileen Joy Castillo",
  "Paolo Enriquez",
  "Kristine Anne Soriano",
  "Mark Anthony Delgado",
  "Camille Rose Pangilinan",
  "Jerome Patrick Valdez",
  "Lorraine Grace Salazar",
];

const PATIENT_DATA: Array<{
  first_name: string;
  last_name: string;
  gender: Gender;
  dob: string;
  marital_status: string;
  blood_group: string;
  allergies: string;
  medical_conditions: string;
  insurance_provider: string;
}> = [
  { first_name: "Mateo", last_name: "Alvarez", gender: Gender.MALE, dob: "1989-03-14", marital_status: "married", blood_group: "O+", allergies: "Penicillin", medical_conditions: "Hypertension", insurance_provider: "Maxicare" },
  { first_name: "Isabella", last_name: "Fernandez", gender: Gender.FEMALE, dob: "1995-07-22", marital_status: "single", blood_group: "A+", allergies: "None", medical_conditions: "Mild Asthma", insurance_provider: "PhilHealth" },
  { first_name: "Lucas", last_name: "Dizon", gender: Gender.MALE, dob: "1978-11-05", marital_status: "married", blood_group: "B+", allergies: "Shellfish", medical_conditions: "Type 2 Diabetes", insurance_provider: "Intellicare" },
  { first_name: "Andrea", last_name: "Mercado", gender: Gender.FEMALE, dob: "2001-01-19", marital_status: "single", blood_group: "AB+", allergies: "Dust mites", medical_conditions: "Allergic Rhinitis", insurance_provider: "Medicard" },
  { first_name: "Miguel", last_name: "Pascual", gender: Gender.MALE, dob: "1967-09-30", marital_status: "widowed", blood_group: "O-", allergies: "Aspirin", medical_conditions: "Coronary Artery Disease", insurance_provider: "PhilHealth" },
  { first_name: "Hannah", last_name: "Tolentino", gender: Gender.FEMALE, dob: "1992-05-12", marital_status: "married", blood_group: "A-", allergies: "None", medical_conditions: "Migraine", insurance_provider: "Maxicare" },
  { first_name: "Nathan", last_name: "Aguilar", gender: Gender.MALE, dob: "1984-12-03", marital_status: "single", blood_group: "B-", allergies: "Latex", medical_conditions: "GERD", insurance_provider: "Cocolife" },
  { first_name: "Chloe", last_name: "Villanueva", gender: Gender.FEMALE, dob: "1998-08-27", marital_status: "single", blood_group: "O+", allergies: "Peanuts", medical_conditions: "None", insurance_provider: "Intellicare" },
  { first_name: "Gabriel", last_name: "Rosales", gender: Gender.MALE, dob: "1973-04-09", marital_status: "married", blood_group: "A+", allergies: "Sulfa drugs", medical_conditions: "Hyperlipidemia", insurance_provider: "Medicard" },
  { first_name: "Samantha", last_name: "De Leon", gender: Gender.FEMALE, dob: "1990-10-16", marital_status: "married", blood_group: "AB-", allergies: "None", medical_conditions: "Hypothyroidism", insurance_provider: "PhilHealth" },
];

const EMERGENCY_RELATIONS = ["mother", "father", "husband", "wife", "other"] as const;

async function seed() {
  console.log("Seeding Project Hygieia (1 admin, 10 nurses, 10 doctors, 10 patients)...");

  await prisma.staff.upsert({
    where: { email: "admin.seed@hygieia.local" },
    update: {
      name: "Dr. Victorino Morales (Admin)",
      role: Role.ADMIN,
      status: Status.ACTIVE,
      department: "Hospital Administration",
    },
    create: {
      id: "seed_admin_01",
      email: "admin.seed@hygieia.local",
      name: "Dr. Victorino Morales (Admin)",
      phone: "+639171000001",
      address: "100 Hygieia Medical Center, Quezon City, Philippines",
      department: "Hospital Administration",
      license_number: "ADM-2026-0001",
      role: Role.ADMIN,
      status: Status.ACTIVE,
      colorCode: COLORS[0],
    },
  });

  for (let i = 0; i < 10; i++) {
    const idx = String(i + 1).padStart(2, "0");
    await prisma.staff.upsert({
      where: { email: `nurse${idx}.seed@hygieia.local` },
      update: {
        name: NURSE_NAMES[i],
        role: Role.NURSE,
        status: Status.ACTIVE,
        department: DEPARTMENTS[i],
      },
      create: {
        id: `seed_nurse_${idx}`,
        email: `nurse${idx}.seed@hygieia.local`,
        name: NURSE_NAMES[i],
        phone: `+6391720000${idx}`,
        address: `${10 + i} Mabini St, Makati City, Philippines`,
        department: DEPARTMENTS[i],
        license_number: `RN-2026-${1000 + i}`,
        role: Role.NURSE,
        status: Status.ACTIVE,
        colorCode: COLORS[i % COLORS.length],
      },
    });
  }

  const doctorIds: string[] = [];
  for (let i = 0; i < DOCTOR_NAMES.length; i++) {
    const idx = String(i + 1).padStart(2, "0");
    const deptIdx = i % DEPARTMENTS.length;
    const doctorId = `seed_doctor_${idx}`;
    const schedule =
      i % 2 === 0
        ? [
            { day: "Monday", start_time: "08:00", close_time: "17:00" },
            { day: "Tuesday", start_time: "08:00", close_time: "17:00" },
            { day: "Wednesday", start_time: "08:00", close_time: "17:00" },
            { day: "Thursday", start_time: "08:00", close_time: "17:00" },
            { day: "Friday", start_time: "08:00", close_time: "17:00" },
            { day: "Saturday", start_time: "09:00", close_time: "15:00" },
          ]
        : [
            { day: "Tuesday", start_time: "09:00", close_time: "17:00" },
            { day: "Wednesday", start_time: "10:00", close_time: "18:00" },
            { day: "Thursday", start_time: "10:00", close_time: "18:00" },
            { day: "Friday", start_time: "10:00", close_time: "18:00" },
            { day: "Saturday", start_time: "08:00", close_time: "16:00" },
            { day: "Sunday", start_time: "09:00", close_time: "15:00" },
          ];

    const doctor = await prisma.doctor.upsert({
      where: { email: `doctor${idx}.seed@hygieia.local` },
      update: {
        name: DOCTOR_NAMES[i],
        specialization: SPECIALIZATIONS[deptIdx],
        department: DEPARTMENTS[deptIdx],
        availability_status: "ACTIVE",
        working_days: {
          deleteMany: {},
          create: schedule,
        },
      },
      create: {
        id: doctorId,
        email: `doctor${idx}.seed@hygieia.local`,
        name: DOCTOR_NAMES[i],
        specialization: SPECIALIZATIONS[deptIdx],
        license_number: `PRC-MD-2026-${2000 + i}`,
        phone: `+6391730000${idx}`,
        address: `${200 + i} Ayala Ave, Makati City, Philippines`,
        department: DEPARTMENTS[deptIdx],
        availability_status: "ACTIVE",
        colorCode: COLORS[i % COLORS.length],
        type: i % 2 === 0 ? JOBTYPE.FULL : JOBTYPE.PART,
        working_days: {
          create: schedule,
        },
      },
    });
    doctorIds.push(doctor.id);
  }

  const patientIds: string[] = [];
  for (let i = 0; i < 10; i++) {
    const idx = String(i + 1).padStart(2, "0");
    const p = PATIENT_DATA[i];
    const patient = await prisma.patient.upsert({
      where: { email: `patient${idx}.seed@hygieia.local` },
      update: {
        first_name: p.first_name,
        last_name: p.last_name,
        blood_group: p.blood_group,
      },
      create: {
        id: `seed_patient_${idx}`,
        first_name: p.first_name,
        last_name: p.last_name,
        date_of_birth: new Date(p.dob),
        gender: p.gender,
        phone: `+6391740000${idx}`,
        email: `patient${idx}.seed@hygieia.local`,
        marital_status: p.marital_status,
        address: `${50 + i} Katipunan Ave, Quezon City, Philippines`,
        emergency_contact_name: `Emergency Contact (${p.last_name})`,
        emergency_contact_number: `+6391750000${idx}`,
        relation: EMERGENCY_RELATIONS[i % EMERGENCY_RELATIONS.length],
        blood_group: p.blood_group,
        allergies: p.allergies,
        medical_conditions: p.medical_conditions,
        medical_history: "Routine annual physical completed",
        insurance_provider: p.insurance_provider,
        insurance_number: `HMO-2026-00${idx}`,
        privacy_consent: true,
        service_consent: true,
        medical_consent: true,
        colorCode: COLORS[i % COLORS.length],
      },
    });
    patientIds.push(patient.id);
  }

  const seededAppointments = await prisma.appointment.findMany({
    where: { patient_id: { in: patientIds } },
    orderBy: { id: "asc" },
  });

  if (seededAppointments.length === 0) {
    const statuses: AppointmentStatus[] = [
      AppointmentStatus.SCHEDULED,
      AppointmentStatus.PENDING,
      AppointmentStatus.COMPLETED,
      AppointmentStatus.SCHEDULED,
    ];
    const types = ["General Checkup", "Follow-up Consultation", "Lab Review", "Specialist Referral"];
    const now = new Date();

    for (let i = 0; i < 15; i++) {
      const apptDate = new Date(now);
      apptDate.setDate(now.getDate() + (i - 3));
      const created = await prisma.appointment.create({
        data: {
          patient_id: patientIds[i % patientIds.length],
          doctor_id: doctorIds[i % doctorIds.length],
          appointment_date: apptDate,
          time: `${String(9 + (i % 7)).padStart(2, "0")}:00`,
          status: statuses[i % statuses.length],
          type: types[i % types.length],
          reason: `Clinical visit #${i + 1} — ${DEPARTMENTS[i % DEPARTMENTS.length]}`,
        },
      });
      seededAppointments.push(created);
    }
  }

  await prisma.advancedSettings.upsert({
    where: { id: "global" },
    update: {
      urgentThreshold: 40,
      emergencyThreshold: 70,
      enableSymptomCombinations: true,
      showPartialMatches: true,
    },
    create: {
      id: "global",
      sensitivityLevel: 70,
      showPartialMatches: true,
      enableSymptomCombinations: true,
      urgentThreshold: 40,
      emergencyThreshold: 70,
    },
  });

  const keywordGroups: Array<{
    name: string;
    department: string;
    priority: PriorityLevel;
    baseScore: number;
    description: string;
    keywords: Array<{ text: string; weight: number; isPartialMatch?: boolean; color: string }>;
  }> = [
    {
      name: "Emergency Red-Flag Symptoms",
      department: "Emergency Medicine",
      priority: PriorityLevel.EMERGENCY,
      baseScore: 90,
      description: "Life-threatening acute symptoms requiring immediate triage.",
      keywords: [
        { text: "chest pain", weight: 75, color: "red" },
        { text: "shortness of breath", weight: 70, color: "red" },
        { text: "difficulty breathing", weight: 75, color: "red" },
        { text: "unconscious", weight: 90, color: "red" },
        { text: "severe bleeding", weight: 85, color: "red" },
        { text: "stroke", weight: 90, isPartialMatch: true, color: "red" },
        { text: "anaphylaxis", weight: 90, color: "red" },
        { text: "poisoning", weight: 85, color: "red" },
        { text: "severe burn", weight: 75, color: "red" },
      ],
    },
    {
      name: "Cardiology & Vascular Urgent",
      department: "Cardiology",
      priority: PriorityLevel.URGENT,
      baseScore: 72,
      description: "Cardiovascular complaints requiring prompt evaluation.",
      keywords: [
        { text: "palpitations", weight: 50, color: "amber" },
        { text: "irregular heartbeat", weight: 60, color: "amber" },
        { text: "high blood pressure", weight: 55, color: "amber" },
        { text: "hypertension", weight: 45, color: "amber" },
        { text: "chest tightness", weight: 65, color: "amber" },
        { text: "fainting", weight: 65, color: "amber" },
      ],
    },
    {
      name: "Neurology & Head Trauma",
      department: "Neurology",
      priority: PriorityLevel.URGENT,
      baseScore: 72,
      description: "Concussion, seizures, focal deficits, and severe headache.",
      keywords: [
        { text: "concussion", weight: 60, color: "amber" },
        { text: "head injury", weight: 75, color: "red" },
        { text: "seizure", weight: 85, color: "red" },
        { text: "slurred speech", weight: 80, color: "red" },
        { text: "numbness", weight: 50, isPartialMatch: true, color: "amber" },
        { text: "dizziness", weight: 40, color: "amber" },
        { text: "migraine", weight: 40, color: "amber" },
        { text: "severe headache", weight: 55, color: "amber" },
      ],
    },
    {
      name: "Respiratory & Pediatric Acute",
      department: "Pediatrics",
      priority: PriorityLevel.URGENT,
      baseScore: 68,
      description: "Fever, wheezing, dehydration, and acute respiratory symptoms.",
      keywords: [
        { text: "high fever", weight: 55, color: "orange" },
        { text: "fever", weight: 35, color: "orange" },
        { text: "wheezing", weight: 55, color: "orange" },
        { text: "asthma attack", weight: 75, color: "red" },
        { text: "persistent cough", weight: 40, color: "orange" },
        { text: "dehydration", weight: 55, color: "orange" },
        { text: "ear infection", weight: 35, color: "orange" },
      ],
    },
    {
      name: "Orthopedics & Musculoskeletal",
      department: "Orthopedics",
      priority: PriorityLevel.URGENT,
      baseScore: 60,
      description: "Fractures, dislocations, sprains, and acute joint trauma.",
      keywords: [
        { text: "fracture", weight: 65, color: "orange" },
        { text: "broken bone", weight: 70, color: "orange" },
        { text: "dislocation", weight: 65, color: "orange" },
        { text: "sprain", weight: 35, color: "amber" },
        { text: "severe back pain", weight: 45, color: "amber" },
        { text: "joint swelling", weight: 35, color: "amber" },
      ],
    },
    {
      name: "OB-GYN & Maternal Care",
      department: "Obstetrics & Gynecology",
      priority: PriorityLevel.URGENT,
      baseScore: 70,
      description: "Pregnancy complications, contractions, and gynecologic care.",
      keywords: [
        { text: "pregnancy bleeding", weight: 85, color: "red" },
        { text: "contractions", weight: 70, color: "red" },
        { text: "pelvic pain", weight: 45, color: "amber" },
        { text: "prenatal checkup", weight: 20, color: "blue" },
        { text: "morning sickness", weight: 25, color: "blue" },
      ],
    },
    {
      name: "General Surgery & Acute Abdomen",
      department: "General Surgery",
      priority: PriorityLevel.URGENT,
      baseScore: 68,
      description: "Appendicitis signs, deep lacerations, and post-op concerns.",
      keywords: [
        { text: "severe abdominal pain", weight: 70, color: "red" },
        { text: "appendicitis", weight: 80, color: "red" },
        { text: "deep laceration", weight: 70, color: "red" },
        { text: "wound infection", weight: 50, color: "orange" },
        { text: "hernia", weight: 45, color: "amber" },
      ],
    },
    {
      name: "Internal Medicine & Metabolic",
      department: "Internal Medicine",
      priority: PriorityLevel.URGENT,
      baseScore: 55,
      description: "Diabetes, GI distress, infections, and chronic disease flares.",
      keywords: [
        { text: "blood sugar", weight: 50, color: "amber" },
        { text: "vomiting", weight: 40, color: "orange" },
        { text: "diarrhea", weight: 35, color: "orange" },
        { text: "stomach pain", weight: 35, color: "amber" },
        { text: "fatigue", weight: 25, color: "blue" },
        { text: "chills", weight: 30, color: "orange" },
      ],
    },
    {
      name: "Dermatology & Skin Conditions",
      department: "Dermatology",
      priority: PriorityLevel.NORMAL,
      baseScore: 35,
      description: "Rashes, hives, eczema, and skin lesions.",
      keywords: [
        { text: "hives", weight: 45, color: "amber" },
        { text: "rash", weight: 25, color: "blue" },
        { text: "eczema", weight: 20, color: "blue" },
        { text: "skin infection", weight: 40, color: "orange" },
        { text: "acne", weight: 15, color: "blue" },
      ],
    },
    {
      name: "Routine & Preventive Care",
      department: "Family Medicine",
      priority: PriorityLevel.NORMAL,
      baseScore: 30,
      description: "Standard outpatient checkups, refills, and lab follow-ups.",
      keywords: [
        { text: "annual physical", weight: 15, color: "blue" },
        { text: "follow-up", weight: 15, isPartialMatch: true, color: "blue" },
        { text: "vaccination", weight: 15, color: "blue" },
        { text: "lab review", weight: 15, color: "blue" },
        { text: "cough", weight: 20, color: "blue" },
        { text: "sore throat", weight: 20, color: "blue" },
        { text: "prescription refill", weight: 10, color: "blue" },
      ],
    },
  ];

  for (const grp of keywordGroups) {
    const group = await prisma.keywordGroup.upsert({
      where: { name: grp.name },
      update: {
        department: grp.department,
        priority: grp.priority,
        baseScore: grp.baseScore,
        description: grp.description,
        isActive: true,
      },
      create: {
        name: grp.name,
        department: grp.department,
        priority: grp.priority,
        baseScore: grp.baseScore,
        description: grp.description,
        isActive: true,
      },
    });

    for (const kw of grp.keywords) {
      await prisma.keyword.upsert({
        where: { text_groupId: { text: kw.text, groupId: group.id } },
        update: {
          weight: kw.weight,
          isPartialMatch: kw.isPartialMatch ?? false,
          color: kw.color,
          isActive: true,
        },
        create: {
          text: kw.text,
          weight: kw.weight,
          isPartialMatch: kw.isPartialMatch ?? false,
          color: kw.color,
          isActive: true,
          groupId: group.id,
        },
      });
    }
  }

  const sampleAssessments: Array<{ condition: string; score: number; level: PriorityLevel; notes: string }> = [
    { condition: "Acute chest pain with shortness of breath", score: 92, level: PriorityLevel.EMERGENCY, notes: "Immediate ECG and vitals triage required." },
    { condition: "Recurring palpitations and elevated blood pressure", score: 74, level: PriorityLevel.URGENT, notes: "Prioritize cardiology review within 2 hours." },
    { condition: "High fever and wheezing for 48 hours", score: 70, level: PriorityLevel.URGENT, notes: "Monitor SpO2 and pediatric respiratory status." },
    { condition: "Routine annual physical and lab review", score: 28, level: PriorityLevel.NORMAL, notes: "Standard outpatient queue." },
    { condition: "Mild migraine follow-up and prescription refill", score: 38, level: PriorityLevel.NORMAL, notes: "Routine consultation." },
  ];

  for (let i = 0; i < seededAppointments.length; i++) {
    const appt = seededAppointments[i];
    const sample = sampleAssessments[i % sampleAssessments.length];
    await prisma.priorityAssessment.upsert({
      where: { appointment_id: appt.id },
      update: {},
      create: {
        appointment_id: appt.id,
        patient_id: appt.patient_id,
        condition: sample.condition,
        appointment_type: appt.type,
        priority_score: sample.score,
        priority_level: sample.level,
        notes: sample.notes,
        manual_override: false,
      },
    });
  }

  console.log("Seeding complete: 1 admin, 10 nurses, 10 doctors, 10 patients, 15 appointments, 4 keyword groups (18 keywords), advanced settings, and 15 priority assessments ready.");
}

seed()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
