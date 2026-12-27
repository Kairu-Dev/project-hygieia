import Link from "next/link";
import { ArrowRight, CheckCircle, Circle } from "@phosphor-icons/react/dist/ssr";
import { BentoPanel } from "@/components/primitives";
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
        ? `Get ready for your ${nextAppointment.type} with ${nextAppointment.doctorName}`
        : "Book your next check-up",
      description: nextAppointment
        ? `Scheduled for ${nextAppointment.date} at ${nextAppointment.time}. Bring your current medicines.`
        : "Schedule a routine visit or follow-up with a doctor you trust.",
      href: nextAppointment
        ? `/record/appointments/${nextAppointment.id}`
        : "/record/appointments",
      cta: nextAppointment ? "View Visit" : "Book Visit",
      completed: Boolean(nextAppointment),
    },
    {
      id: "medications",
      title:
        activePrescriptions.length > 0
          ? `Review ${activePrescriptions.length} active ${
              activePrescriptions.length === 1 ? "medicine" : "medicines"
            }`
          : "View your health summary",
      description:
        followUpPlan ||
        "See your daily medicine schedule, recent lab results, and vital signs.",
      href: "/patient/self?category=overview",
      cta: "Open Summary",
      completed: false,
    },
    {
      id: "billing",
      title:
        unpaidBillingCount > 0
          ? `Pay ${unpaidBillingCount} unpaid clinic ${
              unpaidBillingCount === 1 ? "bill" : "bills"
            }`
          : "All clinic bills are paid",
      description:
        unpaidBillingCount > 0
          ? "Check your statement in PHP (₱) and pay securely online."
          : "No balance is due right now.",
      href: "/record/billing/patient",
      cta: unpaidBillingCount > 0 ? "Pay Now" : "View Receipts",
      completed: unpaidBillingCount === 0,
    },
    {
      id: "profile",
      title: hasCompleteProfile
        ? "Emergency & health details are complete"
        : "Finish your blood type and emergency contact",
      description: hasCompleteProfile
        ? "Keep your phone number, allergies, and contact person up to date."
        : "A complete profile helps our nurses assist you faster when you arrive.",
      href: "/patient/registration",
      cta: hasCompleteProfile ? "Update Details" : "Complete Profile",
      completed: hasCompleteProfile,
    },
  ];

  return (
    <BentoPanel
      title="Your Care Checklist"
      subtitle="Simple next steps to stay on top of your health"
      divided
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            {item.completed ? (
              <CheckCircle
                weight="fill"
                className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{item.title}</p>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </div>
          </div>

          <Link
            href={item.href}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.cta}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ))}
    </BentoPanel>
  );
}
