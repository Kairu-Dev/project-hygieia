import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PatientNextAppointment } from "./patient-critical-tier";

interface PatientCareChecklistProps {
  nextAppointment: PatientNextAppointment | null;
  activePrescriptions: string[];
  followUpPlan: string | null;
  unpaidBillingCount: number;
  hasCompleteProfile: boolean;
}

interface ChecklistAction {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  completed: boolean;
}

export function PatientCareChecklist({
  nextAppointment,
  activePrescriptions,
  followUpPlan,
  unpaidBillingCount,
  hasCompleteProfile,
}: PatientCareChecklistProps) {
  const items: ChecklistAction[] = [
    {
      id: "visit",
      title: nextAppointment
        ? `Prepare for ${nextAppointment.type} with ${nextAppointment.doctorName}`
        : "Schedule your first or next routine check-up",
      description: nextAppointment
        ? `Scheduled on ${nextAppointment.date} at ${nextAppointment.time}. Bring current medications and lab notes.`
        : "Stay proactive with preventive screenings and physician follow-ups.",
      href: nextAppointment
        ? `/record/appointments/${nextAppointment.id}`
        : "/record/appointments",
      cta: nextAppointment ? "View Visit" : "Schedule",
      completed: Boolean(nextAppointment),
    },
    {
      id: "medications",
      title:
        activePrescriptions.length > 0
          ? `Review ${activePrescriptions.length} active prescription ${
              activePrescriptions.length === 1 ? "entry" : "entries"
            }`
          : "Review your clinical overview & health records",
      description:
        followUpPlan ||
        "Check your 24-hour medication schedule, vitals history, and lab indicators.",
      href: "/patient/self?category=overview",
      cta: "Open Overview",
      completed: false,
    },
    {
      id: "billing",
      title:
        unpaidBillingCount > 0
          ? `Settle ${unpaidBillingCount} pending clinic ${
              unpaidBillingCount === 1 ? "invoice" : "invoices"
            }`
          : "Clinic billing account is up to date",
      description:
        unpaidBillingCount > 0
          ? "View itemized charges and complete online payment before your next visit."
          : "No outstanding balances require action.",
      href: "/record/billing/patient",
      cta: unpaidBillingCount > 0 ? "Pay Now" : "View Receipts",
      completed: unpaidBillingCount === 0,
    },
    {
      id: "profile",
      title: hasCompleteProfile
        ? "Emergency & clinical profile details recorded"
        : "Complete your blood group and emergency contact details",
      description: hasCompleteProfile
        ? "Keep your contact, allergies, and insurance details current."
        : "Completing your health profile speeds up triage and clinical intake.",
      href: "/patient/registration",
      cta: hasCompleteProfile ? "Review Profile" : "Complete Profile",
      completed: hasCompleteProfile,
    },
  ];

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">
          Care Strategy Checklist
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Prioritized next actions for your care plan, visits, and account
        </p>
      </CardHeader>
      <CardContent className="divide-y divide-border p-0">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              {item.completed ? (
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-status-success"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {item.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </div>

            <Link
              href={item.href}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.cta}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
