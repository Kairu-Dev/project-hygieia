-- CreateEnum
CREATE TYPE "ProblemStatus" AS ENUM ('ACTIVE', 'CHRONIC', 'RESOLVED');

-- CreateEnum
CREATE TYPE "LabUrgency" AS ENUM ('STAT', 'URGENT', 'ROUTINE');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('NONE', 'SENIOR_CITIZEN', 'PWD', 'CLINIC');

-- CreateEnum
CREATE TYPE "BodyFindingSeverity" AS ENUM ('LOW', 'MODERATE', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "PrescriptionStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'DISCONTINUED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AppointmentStatus" ADD VALUE 'CHECKED_IN';
ALTER TYPE "AppointmentStatus" ADD VALUE 'IN_CONSULTATION';
ALTER TYPE "AppointmentStatus" ADD VALUE 'NO_SHOW';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PaymentMethod" ADD VALUE 'GCASH';
ALTER TYPE "PaymentMethod" ADD VALUE 'MAYA';
ALTER TYPE "PaymentMethod" ADD VALUE 'BANK_TRANSFER';

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "checked_in_at" TIMESTAMP(3),
ADD COLUMN     "override_reason" TEXT;

-- AlterTable
ALTER TABLE "Diagnosis" ADD COLUMN     "icd10_code" TEXT,
ADD COLUMN     "status" "ProblemStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "LabTest" ADD COLUMN     "is_flagged" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "norm_max" DOUBLE PRECISION,
ADD COLUMN     "norm_min" DOUBLE PRECISION,
ADD COLUMN     "ordered_by_id" TEXT,
ADD COLUMN     "specimen_status" TEXT NOT NULL DEFAULT 'PENDING_COLLECTION',
ADD COLUMN     "unit" TEXT,
ADD COLUMN     "urgency" "LabUrgency" NOT NULL DEFAULT 'ROUTINE',
ADD COLUMN     "verified_at" TIMESTAMP(3),
ADD COLUMN     "verified_by_id" TEXT,
ALTER COLUMN "result" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "discount_type" "DiscountType" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "hmo_covered_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "hmo_loa_number" TEXT,
ADD COLUMN     "hmo_provider" TEXT,
ADD COLUMN     "osca_pwd_id" TEXT,
ADD COLUMN     "philhealth_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "soa_number" TEXT,
ADD COLUMN     "vat_exempt_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "payment_date" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Referral" ADD COLUMN     "patient_consent_at" TIMESTAMP(3),
ADD COLUMN     "pinned_finding_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "pinned_lab_ids" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "share_expires_at" TIMESTAMP(3),
ADD COLUMN     "share_pin_hash" TEXT,
ADD COLUMN     "share_token" TEXT;

-- CreateTable
CREATE TABLE "PaymentTender" (
    "id" SERIAL NOT NULL,
    "payment_id" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "reference_no" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentTender_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BodyFinding" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "diagnosis_id" INTEGER,
    "label" TEXT NOT NULL,
    "body_region" TEXT NOT NULL,
    "coord_x" DOUBLE PRECISION NOT NULL,
    "coord_y" DOUBLE PRECISION NOT NULL,
    "coord_z" DOUBLE PRECISION NOT NULL,
    "severity" "BodyFindingSeverity" NOT NULL DEFAULT 'MODERATE',
    "status" "ProblemStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BodyFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prescription" (
    "id" SERIAL NOT NULL,
    "patient_id" TEXT NOT NULL,
    "doctor_id" TEXT NOT NULL,
    "medical_id" INTEGER NOT NULL,
    "drug_name" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "route" TEXT,
    "morning" BOOLEAN NOT NULL DEFAULT false,
    "afternoon" BOOLEAN NOT NULL DEFAULT false,
    "evening" BOOLEAN NOT NULL DEFAULT false,
    "night" BOOLEAN NOT NULL DEFAULT false,
    "prn" BOOLEAN NOT NULL DEFAULT false,
    "duration_days" INTEGER,
    "instructions" TEXT,
    "status" "PrescriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Immunization" (
    "id" SERIAL NOT NULL,
    "patient_id" TEXT NOT NULL,
    "vaccine_name" TEXT NOT NULL,
    "dose_number" INTEGER NOT NULL DEFAULT 1,
    "administered_at" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Immunization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentTender_payment_id_idx" ON "PaymentTender"("payment_id");

-- CreateIndex
CREATE INDEX "BodyFinding_patient_id_status_idx" ON "BodyFinding"("patient_id", "status");

-- CreateIndex
CREATE INDEX "BodyFinding_diagnosis_id_idx" ON "BodyFinding"("diagnosis_id");

-- CreateIndex
CREATE INDEX "Prescription_patient_id_status_idx" ON "Prescription"("patient_id", "status");

-- CreateIndex
CREATE INDEX "Prescription_medical_id_idx" ON "Prescription"("medical_id");

-- CreateIndex
CREATE INDEX "Prescription_doctor_id_idx" ON "Prescription"("doctor_id");

-- CreateIndex
CREATE INDEX "Immunization_patient_id_administered_at_idx" ON "Immunization"("patient_id", "administered_at");

-- CreateIndex
CREATE INDEX "LabTest_status_urgency_idx" ON "LabTest"("status", "urgency");

-- CreateIndex
CREATE INDEX "LabTest_verified_by_id_idx" ON "LabTest"("verified_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_soa_number_key" ON "Payment"("soa_number");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_share_token_key" ON "Referral"("share_token");

-- AddForeignKey
ALTER TABLE "PaymentTender" ADD CONSTRAINT "PaymentTender_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabTest" ADD CONSTRAINT "LabTest_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diagnosis" ADD CONSTRAINT "Diagnosis_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BodyFinding" ADD CONSTRAINT "BodyFinding_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BodyFinding" ADD CONSTRAINT "BodyFinding_diagnosis_id_fkey" FOREIGN KEY ("diagnosis_id") REFERENCES "Diagnosis"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_medical_id_fkey" FOREIGN KEY ("medical_id") REFERENCES "MedicalRecords"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Immunization" ADD CONSTRAINT "Immunization_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

