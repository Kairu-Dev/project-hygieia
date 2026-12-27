"use client";

import { useEffect, useState } from "react";
import { ReferralUrgency } from "@prisma/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  createReferral,
  getAllDoctors,
} from "@/utils/services/referral-utils";

export interface ReferralPatientPrefill {
  patientId: string;
  patientName?: string;
  allergies?: string;
  summary?: string;
}

interface DoctorOption {
  id: string;
  name: string;
  specialization?: string | null;
}

interface CreateReferralDrawerProps {
  open: boolean;
  doctorId: string;
  prefill?: ReferralPatientPrefill;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void> | void;
}

const DEPARTMENTS = [
  { label: "Cardiology", value: "cardiology" },
  { label: "Neurology", value: "neurology" },
  { label: "Pulmonology", value: "pulmonology" },
  { label: "Orthopedics", value: "orthopedics" },
  { label: "Pediatrics", value: "pediatrics" },
  { label: "Internal Medicine", value: "internal_medicine" },
  { label: "General Surgery", value: "general_surgery" },
  { label: "Radiology", value: "radiology" },
  { label: "Dermatology", value: "dermatology" },
  { label: "Emergency", value: "emergency" },
];

const REFERRAL_TYPES = [
  { label: "Consultation", value: "consultation" },
  { label: "Specialist Opinion", value: "specialist_opinion" },
  { label: "Procedure", value: "procedure" },
  { label: "Imaging", value: "imaging" },
  { label: "Laboratory", value: "laboratory" },
];

export function CreateReferralDrawer({
  open,
  doctorId,
  prefill,
  onOpenChange,
  onCreated,
}: CreateReferralDrawerProps) {
  const formKey = open
    ? `${prefill?.patientId ?? "new"}-${prefill?.allergies ?? ""}-${prefill?.summary ?? ""}`
    : "closed";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="font-display text-lg font-bold">
            Create Referral
          </SheetTitle>
          <SheetDescription>
            {prefill?.patientName
              ? `Pre-filled for ${prefill.patientName}. Select destination and urgency.`
              : "Initiate an internal HERMES specialist consult or department handoff."}
          </SheetDescription>
        </SheetHeader>

        {open ? (
          <CreateReferralForm
            key={formKey}
            doctorId={doctorId}
            prefill={prefill}
            onCancel={() => onOpenChange(false)}
            onCreated={async () => {
              onOpenChange(false);
              await onCreated();
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function CreateReferralForm({
  doctorId,
  prefill,
  onCancel,
  onCreated,
}: {
  doctorId: string;
  prefill?: ReferralPatientPrefill;
  onCancel: () => void;
  onCreated: () => Promise<void> | void;
}) {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [patientId, setPatientId] = useState(prefill?.patientId ?? "");
  const [department, setDepartment] = useState("cardiology");
  const [receivingDoctorId, setReceivingDoctorId] = useState("queue");
  const [referralType, setReferralType] = useState("consultation");
  const [urgency, setUrgency] = useState<ReferralUrgency>(
    ReferralUrgency.ROUTINE
  );
  const [reason, setReason] = useState("");
  const [allergies, setAllergies] = useState(prefill?.allergies ?? "");
  const [clinicalNotes, setClinicalNotes] = useState(prefill?.summary ?? "");

  useEffect(() => {
    let cancelled = false;
    void getAllDoctors().then((res) => {
      if (cancelled || !res.success || !Array.isArray(res.data)) return;
      setDoctors(
        res.data
          .filter((doc) => doc.id !== doctorId)
          .map((doc) => ({
            id: doc.id,
            name: doc.name,
            specialization: doc.specialization,
          }))
      );
    });
    return () => {
      cancelled = true;
    };
  }, [doctorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPatient = patientId.trim();
    const trimmedReason = reason.trim();

    if (!trimmedPatient || !trimmedReason) {
      toast.error("Patient ID and reason for referral are required");
      return;
    }

    setSubmitting(true);
    try {
      const refNum = `REF-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      const res = await createReferral({
        referral_number: refNum,
        patient_id: trimmedPatient,
        referring_doctor_id: doctorId,
        referred_to_doctor_id:
          receivingDoctorId === "queue" ? null : receivingDoctorId,
        referred_department: department,
        referral_type: referralType,
        urgency,
        reason_for_referral: trimmedReason,
        allergies: allergies.trim() || undefined,
        clinical_notes: clinicalNotes.trim() || undefined,
      });

      if (!res.success) {
        toast.error(res.message ?? "Failed to create referral");
        return;
      }

      toast.success(`Referral ${refNum} created`);
      await onCreated();
    } catch {
      toast.error("Failed to create referral");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
          <div className="flex-1 space-y-4 px-6 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="create-ref-patient-id">Patient ID</Label>
              <Input
                id="create-ref-patient-id"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="e.g. pat_12345"
                required
              />
              {prefill?.patientName ? (
                <p className="text-xs text-muted-foreground">
                  Selected patient: {prefill.patientName}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-ref-dept">Receiving Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger id="create-ref-dept">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept.value} value={dept.value}>
                        {dept.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-ref-urgency">Urgency</Label>
                <Select
                  value={urgency}
                  onValueChange={(v) => setUrgency(v as ReferralUrgency)}
                >
                  <SelectTrigger id="create-ref-urgency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ReferralUrgency.ROUTINE}>
                      Routine
                    </SelectItem>
                    <SelectItem value={ReferralUrgency.URGENT}>
                      Urgent
                    </SelectItem>
                    <SelectItem value={ReferralUrgency.EMERGENCY}>
                      Emergency
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-ref-doctor">Receiving Doctor</Label>
                <Select
                  value={receivingDoctorId}
                  onValueChange={setReceivingDoctorId}
                >
                  <SelectTrigger id="create-ref-doctor">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="queue">Department Queue</SelectItem>
                    {doctors.map((doc) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        {doc.name}
                        {doc.specialization ? ` · ${doc.specialization}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-ref-type">Referral Type</Label>
                <Select value={referralType} onValueChange={setReferralType}>
                  <SelectTrigger id="create-ref-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REFERRAL_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-ref-reason">Reason for Referral</Label>
              <Textarea
                id="create-ref-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Concise clinical question or consult request..."
                rows={3}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-ref-allergies">Known Allergies</Label>
              <Input
                id="create-ref-allergies"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g. Penicillin, NKDA"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-ref-notes">Clinical Summary / Notes</Label>
              <Textarea
                id="create-ref-notes"
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="Relevant history, vitals, medications, or imaging findings..."
                rows={3}
              />
            </div>
          </div>

          <SheetFooter className="border-t border-border bg-surface-subtle/60 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Sending..." : "Send Referral"}
            </Button>
          </SheetFooter>
        </form>
  );
}
