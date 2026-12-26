import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { checkRole } from "@/utils/roles";
import { ReviewForm } from "../dialogs/review-form";
import ReferralForm from "../forms/referral-form";

const linkClass =
  "inline-flex items-center rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

const AppointmentQuickLinks = async ({
  staffId,
  patientId,
}: {
  staffId: string;
  patientId: string;
}) => {
  const isPatient = await checkRole("PATIENT");
  const isAdmin = await checkRole("ADMIN");
  const isDoctor = await checkRole("DOCTOR");
  const isNurse = await checkRole("NURSE");

  return (
    <Card className="w-full shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Quick Links</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {(isAdmin || isDoctor || isNurse || isPatient) && (
          <Link href="?category=overview" className={linkClass}>
            Clinical Overview
          </Link>
        )}
        <Link href="?category=charts" className={linkClass}>
          Charts
        </Link>
        <Link href="?category=appointments" className={linkClass}>
          Appointments
        </Link>

        {(isAdmin || isDoctor) && (
          <Link href="?category=diagnosis" className={linkClass}>
            Diagnosis
          </Link>
        )}

        {!isNurse && (
          <Link href="?category=billing" className={linkClass}>
            Bills
          </Link>
        )}

        <Link href="?category=medical-history" className={linkClass}>
          Medical History
        </Link>

        {!isNurse && (
          <Link href="?category=payments" className={linkClass}>
            Payments
          </Link>
        )}

        <Link href="?category=appointments#vital-signs" className={linkClass}>
          Vital Signs
        </Link>

        {isPatient && <ReviewForm staffId={staffId} />}

        {isDoctor && patientId && (
          <ReferralForm doctorId={staffId} patientId={patientId} />
        )}
      </CardContent>
    </Card>
  );
};

export default AppointmentQuickLinks;