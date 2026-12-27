"use client";

import { useState } from "react";
import Link from "next/link";
import { DotsThree } from "@phosphor-icons/react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoutButton } from "@/components/logout-button";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";
import {
  getPatientNav,
  isNavItemActive,
  type NavGroup,
  type NavItem,
} from "./nav-config";

interface MobileBottomNavProps {
  primary: NavItem[];
  overflowGroups: NavGroup[];
  pathname: string | null;
  role: string;
}

export function MobileBottomNav({
  primary,
  overflowGroups,
  pathname,
  role,
}: MobileBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const isPatient = role.trim().toLowerCase() === "patient";

  if (isPatient) {
    const patientItems = getPatientNav();
    return (
      <nav
        aria-label="Mobile navigation"
        className="print-hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="flex items-stretch justify-around px-1 py-1">
          {patientItems.map((item) => {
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
                  "flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-scrub-patient-text"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className="size-5 shrink-0"
                  weight={active ? "duotone" : "regular"}
                  aria-hidden="true"
                />
                <span className="max-w-[72px] truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="print-hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="flex items-stretch justify-around px-1 py-1">
        {primary.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item.href, pathname, role);
          return (
            <Link
              key={`${item.href}-${item.name}`}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon
                className="size-5 shrink-0"
                weight={active ? "duotone" : "regular"}
                aria-hidden="true"
              />
              <span className="max-w-[72px] truncate">{item.name}</span>
            </Link>
          );
        })}

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="More navigation options"
              className="flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <DotsThree className="size-5 shrink-0" weight="bold" aria-hidden="true" />
              <span>More</span>
            </button>
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="max-h-[80vh] overflow-y-auto rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
          >
            <SheetHeader className="text-left">
              <SheetTitle>Navigation</SheetTitle>
              <SheetDescription>
                Additional workspace destinations and account controls.
              </SheetDescription>
            </SheetHeader>

            <div className="mt-4 space-y-4">
              {overflowGroups.map((group) => (
                <div key={group.module} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(item.href, pathname, role);
                    return (
                      <Link
                        key={`${group.module}-${item.href}-${item.name}`}
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                          active
                            ? "bg-primary/10 text-primary"
                            : "text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm font-medium text-muted-foreground">
                Appearance
              </span>
              <ModeToggle />
            </div>

            <div className="mt-4">
              <LogoutButton />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
