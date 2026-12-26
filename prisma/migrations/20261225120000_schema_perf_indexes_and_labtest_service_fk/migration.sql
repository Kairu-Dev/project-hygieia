-- DropIndex
DROP INDEX IF EXISTS "LabTest_service_id_key";

-- DropIndex
DROP INDEX IF EXISTS "Referral_referral_number_idx";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Appointment_status_appointment_date_idx" ON "Appointment"("status", "appointment_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Appointment_doctor_id_appointment_date_idx" ON "Appointment"("doctor_id", "appointment_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Appointment_patient_id_appointment_date_idx" ON "Appointment"("patient_id", "appointment_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Appointment_priority_level_appointment_date_idx" ON "Appointment"("priority_level", "appointment_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_user_id_created_at_idx" ON "AuditLog"("user_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_model_record_id_idx" ON "AuditLog"("model", "record_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Diagnosis_patient_id_idx" ON "Diagnosis"("patient_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Diagnosis_medical_id_idx" ON "Diagnosis"("medical_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Diagnosis_doctor_id_idx" ON "Diagnosis"("doctor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "LabTest_record_id_idx" ON "LabTest"("record_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "LabTest_service_id_idx" ON "LabTest"("service_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MedicalRecords_patient_id_idx" ON "MedicalRecords"("patient_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MedicalRecords_appointment_id_idx" ON "MedicalRecords"("appointment_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MedicalRecords_doctor_id_idx" ON "MedicalRecords"("doctor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PatientBills_bill_id_idx" ON "PatientBills"("bill_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PatientBills_service_id_idx" ON "PatientBills"("service_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Payment_patient_id_idx" ON "Payment"("patient_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Payment_status_bill_date_idx" ON "Payment"("status", "bill_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Rating_staff_id_idx" ON "Rating"("staff_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Rating_patient_id_idx" ON "Rating"("patient_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Referral_status_urgency_idx" ON "Referral"("status", "urgency");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "VitalSigns_patient_id_created_at_idx" ON "VitalSigns"("patient_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "VitalSigns_medical_id_idx" ON "VitalSigns"("medical_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "WorkingDays_doctor_id_idx" ON "WorkingDays"("doctor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "keywords_groupId_isActive_idx" ON "keywords"("groupId", "isActive");
