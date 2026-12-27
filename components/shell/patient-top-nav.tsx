"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useAuth, UserButton } from "@clerk/nextjs";
import { Pulse } from "@phosphor-icons/react";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";
import {
  getPatientNav,
  isNavItemActive,
  resolveBreadcrumb,
} from "./nav-config";

interface PatientTopNavProps {
  pathname: string | null;
}

const emptySubscribe = () => () => {};

export function PatientTopNav({ pathname }: PatientTopNavProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { userId } = useAuth();
  const navItems = getPatientNav();
  const { title } = resolveBreadcrumb(pathname, "patient");

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-card print-hidden">
      <div className="h-[3px] w-full bg-scrub-patient" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/patient"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-scrub-patient-surface text-scrub-patient-text">
              <Pulse className="h-4 w-4" weight="bold" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-foreground">
              Hygieia
            </span>
          </Link>
          <span className="hidden rounded-full border border-scrub-patient/25 bg-scrub-patient-surface px-2.5 py-0.5 text-xs font-medium text-scrub-patient-text sm:inline-flex">
            Patient
          </span>
          <span className="truncate text-sm font-medium text-muted-foreground md:hidden">
            {title}
          </span>
        </div>

        <nav
          aria-label="Patient navigation"
          className="hidden items-center gap-1 rounded-full border border-border bg-surface-subtle p-1 md:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/patient"
                ? pathname === "/patient" || pathname === "/"
                : isNavItemActive(item.href, pathname, "patient");

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active && "text-scrub-patient-text"
                  )}
                  weight={active ? "duotone" : "regular"}
                  aria-hidden="true"
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <ModeToggle />
          {isMounted && userId ? (
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-8 w-8 ring-2 ring-scrub-patient",
                },
              }}
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-8 w-8 rounded-full bg-muted"
            />
          )}
        </div>
      </div>
    </header>
  );
}
