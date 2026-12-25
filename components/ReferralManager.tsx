"use client";

import React, { useEffect, useState } from "react";
import {
  getDoctorReferrals as getDoctorReferralsAction,
  updateReferralStatus,
} from "@/utils/services/referral-utils";
/* eslint-disable */
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileImage } from "@/components/profile-image";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Search,
  FileHeart,
  Filter,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRightCircle,
  RefreshCw,
  LucideIcon,
  FileUp,
  FileDown,
} from "lucide-react";
import { ReferralStatus, ReferralUrgency } from "@prisma/client";

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  img?: string | null;
  colorCode?: string | null;
}

interface Doctor {
  id: string;
  name: string;
  img?: string | null;
  colorCode?: string | null;
  specialization?: string;
}

interface Referral {
  follow_up_date: React.JSX.Element;
  authorization_number: React.JSX.Element;
  external_contact: React.JSX.Element;
  diagnosis: React.JSX.Element;
  symptoms: React.JSX.Element;
  clinical_notes: React.JSX.Element;
  medical_history: React.JSX.Element;
  current_medications: React.JSX.Element;
  allergies: React.JSX.Element;
  test_results: React.JSX.Element;
  insurance_details: React.JSX.Element;
  special_instructions: React.JSX.Element;
  follow_up_instructions: React.JSX.Element;
  id: number;
  referral_number: string;
  patient_id: string;
  patient: Patient;
  referring_doctor_id: string;
  referring_doctor: Doctor;
  referred_to_doctor_id?: string | null;
  referred_to_doctor?: Doctor | null;
  external_doctor_name?: string;
  external_facility?: string;
  referral_date: string;
  referred_department: string;
  referral_type: string;
  reason_for_referral: string;
  status: ReferralStatus;
  urgency: ReferralUrgency;
  created_at: string;
  updated_at: string;
}

type StatusConfigType = {
  [key in ReferralStatus]: {
    variant: "warning" | "success" | "danger" | "info" | "secondary";
    icon: LucideIcon;
    label: string;
  };
};

type UrgencyConfigType = {
  [key in ReferralUrgency]: {
    variant: "info" | "warning" | "danger";
    label: string;
  };
};

const STATUS_CONFIG: StatusConfigType = {
  PENDING: { variant: "warning", icon: HelpCircle, label: "Pending" },
  ACCEPTED: { variant: "success", icon: CheckCircle2, label: "Accepted" },
  REJECTED: { variant: "danger", icon: XCircle, label: "Rejected" },
  COMPLETED: { variant: "info", icon: CheckCircle2, label: "Completed" },
  CANCELLED: { variant: "secondary", icon: XCircle, label: "Cancelled" },
};

const URGENCY_CONFIG: UrgencyConfigType = {
  ROUTINE: { variant: "info", label: "Routine" },
  URGENT: { variant: "warning", label: "Urgent" },
  EMERGENCY: { variant: "danger", label: "Emergency" },
};

export const ReferralManager = ({ doctorId }: { doctorId: string }) => {
  const [activeTab, setActiveTab] = useState("sent");
  const [loading, setLoading] = useState(true);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [filteredReferrals, setFilteredReferrals] = useState<Referral[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadReferrals = async (showSuccessToast = false) => {
    setLoading(true);
    try {
      if (!doctorId) {
        toast.error("Unable to load referrals: Missing doctor ID");
        return;
      }

      const result = await getDoctorReferralsAction(doctorId);
      if (result.success && result.data) {
        const mappedReferrals = result.data.map((referral: any) => ({
          ...referral,
          external_doctor_name: referral.external_doctor_name ?? undefined,
        }));
        setReferrals(mappedReferrals);
        if (showSuccessToast) {
          toast.success("Referrals refreshed");
        }
      } else {
        toast.error(`Failed to load referrals: ${result.message}`);
      }
    } catch {
      toast.error("An error occurred while loading referrals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferrals(false);
  }, [doctorId]);

  useEffect(() => {
    if (!referrals.length) {
      setFilteredReferrals([]);
      return;
    }

    let filtered = referrals.filter((referral) =>
      activeTab === "sent"
        ? referral.referring_doctor_id === doctorId
        : referral.referred_to_doctor_id === doctorId
    );

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (referral) =>
          referral.referral_number?.toLowerCase().includes(searchLower) ||
          referral.patient?.first_name?.toLowerCase().includes(searchLower) ||
          referral.patient?.last_name?.toLowerCase().includes(searchLower) ||
          `${referral.patient?.first_name} ${referral.patient?.last_name}`
            .toLowerCase()
            .includes(searchLower) ||
          referral.referred_department?.toLowerCase().includes(searchLower) ||
          (activeTab === "sent" &&
            referral.referred_to_doctor?.name?.toLowerCase().includes(searchLower)) ||
          (activeTab === "received" &&
            referral.referring_doctor?.name?.toLowerCase().includes(searchLower))
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((referral) => referral.status === statusFilter);
    }

    if (urgencyFilter !== "all") {
      filtered = filtered.filter((referral) => referral.urgency === urgencyFilter);
    }

    setFilteredReferrals(filtered);
  }, [referrals, activeTab, searchTerm, statusFilter, urgencyFilter, doctorId]);

  const viewReferralDetails = (referralId: number) => {
    const referral = referrals.find((r) => r.id === referralId);
    if (referral) {
      setSelectedReferral(referral);
      setDialogOpen(true);
    } else {
      toast.error("Could not find referral details");
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const getStatusConfig = (status: ReferralStatus) =>
    STATUS_CONFIG[status] ?? {
      variant: "secondary" as const,
      icon: HelpCircle,
      label: status,
    };

  const getUrgencyConfig = (urgency: ReferralUrgency) =>
    URGENCY_CONFIG[urgency] ?? {
      variant: "info" as const,
      label: urgency,
    };

  const handleStatusUpdate = async (
    referralId: number,
    newStatus: "ACCEPTED" | "REJECTED"
  ) => {
    try {
      setLoading(true);
      const result = await updateReferralStatus(referralId.toString(), newStatus);
      if (result.success) {
        toast.success(`Referral ${newStatus.toLowerCase()} successfully`);
        setReferrals((prev) =>
          prev.map((ref) =>
            ref.id === referralId
              ? { ...ref, status: newStatus as ReferralStatus }
              : ref
          )
        );
        setDialogOpen(false);
      } else {
        toast.error(`Failed to update referral: ${result.message}`);
      }
    } catch {
      toast.error("An error occurred while updating the referral");
    } finally {
      setLoading(false);
    }
  };

  function renderReferralsList(tabType: "sent" | "received") {
    if (loading) {
      return (
        <div className="grid grid-cols-1 gap-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="shadow-none">
              <CardContent className="p-5">
                <div className="flex gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 space-y-2.5">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3.5 w-32" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    const displayReferrals = filteredReferrals.filter((referral) =>
      tabType === "sent"
        ? referral.referring_doctor_id === doctorId
        : referral.referred_to_doctor_id === doctorId
    );

    if (displayReferrals.length === 0) {
      return (
        <div className="rounded-lg border border-dashed border-border bg-surface-subtle py-14 text-center">
          <FileHeart className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
          <h3 className="text-base font-semibold text-foreground">
            No {tabType} referrals found
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {tabType === "sent"
              ? "Referrals you send to other clinicians will appear here."
              : "Referrals assigned to you by other clinicians will appear here."}
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3">
        {displayReferrals.map((referral) => {
          const statusConfig = getStatusConfig(referral.status);
          const StatusIcon = statusConfig.icon;
          const urgencyConfig = getUrgencyConfig(referral.urgency);
          const otherDoctor =
            tabType === "sent"
              ? referral.referred_to_doctor
              : referral.referring_doctor;

          return (
            <Card
              key={referral.id}
              className="cursor-pointer shadow-none transition-colors hover:border-primary/40 hover:bg-surface-subtle"
              onClick={() => viewReferralDetails(referral.id)}
            >
              <CardContent className="p-4 sm:p-5">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <ProfileImage
                      name={`${referral.patient?.first_name} ${referral.patient?.last_name}`}
                      bgColor={referral.patient?.colorCode || undefined}
                      className="flex h-11 w-11 shrink-0 md:flex"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-foreground sm:text-base">
                        {referral.patient?.first_name} {referral.patient?.last_name}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span className="font-clinical inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5">
                          <FileHeart className="h-3 w-3 text-primary" aria-hidden="true" />
                          {referral.referral_number}
                        </span>
                        <span className="font-clinical inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5">
                          <Calendar className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                          {formatDate(referral.referral_date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline">{referral.referred_department}</Badge>
                    <Badge variant="secondary">{referral.referral_type}</Badge>
                    <Badge variant={urgencyConfig.variant}>{urgencyConfig.label}</Badge>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-3 text-sm sm:grid-cols-3 sm:items-center">
                  <div className="flex items-center gap-2">
                    {otherDoctor ? (
                      <>
                        <ProfileImage
                          name={otherDoctor.name}
                          bgColor={otherDoctor.colorCode || undefined}
                          className="h-8 w-8"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            {tabType === "sent" ? "Referred To" : "Referred By"}
                          </p>
                          <p className="truncate font-medium text-foreground">
                            {otherDoctor.name}
                          </p>
                        </div>
                      </>
                    ) : referral.external_doctor_name ? (
                      <div>
                        <p className="text-xs text-muted-foreground">External Doctor</p>
                        <p className="font-medium text-foreground">
                          {referral.external_doctor_name}
                        </p>
                        {referral.external_facility && (
                          <p className="text-xs text-muted-foreground">
                            {referral.external_facility}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {tabType === "sent" ? "Referred To" : "Referred By"}
                        </p>
                        <p className="text-muted-foreground">Not specified</p>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Reason</p>
                    <p className="truncate text-foreground">
                      {referral.reason_for_referral || "N/A"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <Badge variant={statusConfig.variant} className="inline-flex items-center gap-1">
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {statusConfig.label}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      Details
                      <ArrowRightCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-primary/10 text-primary">
            <FileHeart className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Referral Management
            </h1>
            <p className="text-sm text-muted-foreground">
              Review outgoing and incoming clinician referrals
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => loadReferrals(true)}
          disabled={loading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="w-fit">
            <TabsTrigger value="sent" className="gap-1.5">
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Sent
            </TabsTrigger>
            <TabsTrigger value="received" className="gap-1.5">
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Received
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-1 flex-wrap gap-2 lg:max-w-2xl">
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                placeholder="Search patient, referral #, department..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <div className="flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <SelectValue placeholder="Status" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="ACCEPTED">Accepted</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
              <SelectTrigger className="w-[150px]">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <SelectValue placeholder="Urgency" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Urgencies</SelectItem>
                <SelectItem value="ROUTINE">Routine</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
                <SelectItem value="EMERGENCY">Emergency</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="sent" className="mt-0">
          {renderReferralsList("sent")}
        </TabsContent>

        <TabsContent value="received" className="mt-0">
          {renderReferralsList("received")}
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          {selectedReferral && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileHeart className="h-5 w-5 text-primary" aria-hidden="true" />
                  Referral Details
                </DialogTitle>
                <DialogDescription className="font-clinical">
                  Referral #{selectedReferral.referral_number}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-2 space-y-5 text-sm">
                <div className="rounded-md border border-border bg-surface-subtle p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Patient Information
                  </h3>
                  <div className="flex items-center gap-3">
                    <ProfileImage
                      name={`${selectedReferral.patient?.first_name} ${selectedReferral.patient?.last_name}`}
                      bgColor={selectedReferral.patient?.colorCode || undefined}
                      className="flex h-12 w-12 md:flex"
                    />
                    <div>
                      <p className="font-semibold text-foreground">
                        {selectedReferral.patient?.first_name}{" "}
                        {selectedReferral.patient?.last_name}
                      </p>
                      <p className="font-clinical text-xs text-muted-foreground">
                        Patient ID: {selectedReferral.patient_id}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Referral Date</p>
                    <p className="font-clinical font-medium text-foreground">
                      {formatDate(selectedReferral.referral_date)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Department</p>
                    <p className="font-medium text-foreground">
                      {selectedReferral.referred_department}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Type</p>
                    <p className="font-medium text-foreground">
                      {selectedReferral.referral_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusConfig(selectedReferral.status).variant}>
                      {getStatusConfig(selectedReferral.status).label}
                    </Badge>
                    <Badge variant={getUrgencyConfig(selectedReferral.urgency).variant}>
                      {getUrgencyConfig(selectedReferral.urgency).label}
                    </Badge>
                  </div>
                </div>

                <div className="rounded-md border border-border bg-surface-subtle p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Reason for Referral
                  </h3>
                  <p className="whitespace-pre-wrap text-foreground">
                    {selectedReferral.reason_for_referral || "No reason provided"}
                  </p>
                </div>

                {(selectedReferral.diagnosis ||
                  selectedReferral.symptoms ||
                  selectedReferral.clinical_notes) && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {selectedReferral.diagnosis && (
                      <div className="rounded-md border border-border p-3">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Diagnosis
                        </p>
                        <p className="whitespace-pre-wrap text-foreground">
                          {selectedReferral.diagnosis}
                        </p>
                      </div>
                    )}
                    {selectedReferral.symptoms && (
                      <div className="rounded-md border border-border p-3">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Symptoms
                        </p>
                        <p className="whitespace-pre-wrap text-foreground">
                          {selectedReferral.symptoms}
                        </p>
                      </div>
                    )}
                    {selectedReferral.clinical_notes && (
                      <div className="rounded-md border border-border p-3 sm:col-span-2">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Clinical Notes
                        </p>
                        <p className="whitespace-pre-wrap text-foreground">
                          {selectedReferral.clinical_notes}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Close
                </Button>
                {activeTab === "received" && selectedReferral.status === "PENDING" && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() =>
                        handleStatusUpdate(selectedReferral.id, "REJECTED")
                      }
                      disabled={loading}
                    >
                      <XCircle className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Reject
                    </Button>
                    <Button
                      onClick={() =>
                        handleStatusUpdate(selectedReferral.id, "ACCEPTED")
                      }
                      disabled={loading}
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Accept
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReferralManager;
