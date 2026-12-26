import { Activity, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import { getRoleHomePath } from "@/lib/routes";
import { getRole } from "@/utils/roles";

export default async function Home() {
  const { userId } = await auth();
  const role = await getRole();

  if (userId && role) {
    redirect(getRoleHomePath(role));
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface-subtle px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            Project Hygieia
          </span>
        </div>

        <div className="flex items-center gap-3">
          <ModeToggle />
          <Button asChild variant="ghost" size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 py-16">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span>Integrated Hospital Management System</span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Clinical operations, patient records, and scheduling in one calm workspace.
          </h1>

          <p className="max-w-[65ch] text-base leading-relaxed text-muted-foreground">
            Project Hygieia coordinates admissions, triage priority, vital signs,
            diagnoses, referrals, and patient billing across Admin, Doctor, Nurse,
            and Patient portals.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" className="min-h-[44px] gap-2">
              <Link href="/sign-up">
                <span>New Patient Registration</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            <Button asChild variant="outline" size="lg" className="min-h-[44px]">
              <Link href="/sign-in">Sign in to Portal</Link>
            </Button>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-surface-subtle px-6 py-4">
        <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Project Hygieia IHMS. All rights reserved.</p>
          <p className="font-clinical">Role-based clinical access</p>
        </div>
      </footer>
    </div>
  );
}
