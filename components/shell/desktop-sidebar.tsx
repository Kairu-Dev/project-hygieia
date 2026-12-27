"use client";

import Link from "next/link";
import {
  Pulse,
  SidebarSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/utils";
import { useActivePatient } from "./active-patient-context";
import {
  getRoleScrubMeta,
  isNavItemActive,
  type NavGroup,
} from "./nav-config";

interface DesktopSidebarProps {
  groups: NavGroup[];
  pathname: string | null;
  role: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function DesktopSidebar({
  groups,
  pathname,
  role,
  collapsed,
  onToggleCollapse,
}: DesktopSidebarProps) {
  const { activePatient } = useActivePatient();
  const scrub = getRoleScrubMeta(role);

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "print-hidden sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-rail-border bg-rail-background text-rail-foreground transition-[width] duration-150 ease-out lg:flex",
        collapsed ? "w-16" : "w-[232px]"
      )}
    >
      <div className={cn("h-[3px] w-full shrink-0", scrub.barClass)} aria-hidden="true" />

      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-rail-border px-3",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          href="/"
          className={cn(
            "flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            collapsed && "justify-center"
          )}
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg text-white",
              scrub.barClass
            )}
          >
            <Pulse className="size-4" weight="bold" aria-hidden="true" />
          </span>
          <div className={cn("min-w-0", collapsed && "sr-only")}>
            <span className="block truncate font-display text-base font-bold leading-tight tracking-tight text-rail-foreground">
              Hygieia
            </span>
            <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-rail-muted">
              {scrub.label}
            </span>
          </div>
        </Link>

        {!collapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar (Ctrl+B)"
            className="h-8 w-8 shrink-0 text-rail-muted hover:bg-rail-accent hover:text-rail-foreground"
          >
            <SidebarSimple className="size-4" />
          </Button>
        )}
      </div>

      {collapsed && (
        <div className="flex justify-center border-b border-rail-border py-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar (Ctrl+B)"
            className="h-8 w-8 text-rail-muted hover:bg-rail-accent hover:text-rail-foreground"
          >
            <SidebarSimple className="size-4" />
          </Button>
        </div>
      )}

      {activePatient && !collapsed ? (
        <div className="border-b border-rail-border px-3 py-2.5">
          <Link
            href={`/patient/${activePatient.id}`}
            className="block rounded-xl border border-rail-border bg-rail-surface p-2.5 transition-colors hover:bg-rail-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-rail-muted">
                Active Patient
              </span>
              {activePatient.allergies ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-status-danger/20 px-1.5 py-0.5 text-[10px] font-medium text-red-200">
                  <WarningCircle className="size-3" weight="fill" aria-hidden="true" />
                  Allergy
                </span>
              ) : null}
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-rail-foreground">
              {activePatient.fullName}
            </p>
            <p className="truncate font-clinical text-[11px] text-rail-muted">
              {[activePatient.mrn, activePatient.ageSex].filter(Boolean).join(" · ") ||
                activePatient.id}
            </p>
          </Link>
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto overflow-x-hidden py-3">
        <TooltipProvider delayDuration={200}>
          <nav className="space-y-5 px-2.5">
            {groups.map((group) => (
              <div key={group.module} className="space-y-1">
                {!collapsed && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-rail-muted">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.href, pathname, role);

                  const linkEl = (
                    <Link
                      key={`${group.module}-${item.name}`}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-rail-active-bg text-rail-active-fg"
                          : "text-rail-muted hover:bg-rail-accent hover:text-rail-foreground"
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-y-1.5 left-0 w-[3px] rounded-r-full",
                            scrub.activeBarClass
                          )}
                        />
                      ) : null}
                      <Icon
                        className="size-4 shrink-0"
                        weight={active ? "duotone" : "regular"}
                        aria-hidden="true"
                      />
                      <span className={collapsed ? "sr-only" : "truncate"}>
                        {item.name}
                      </span>
                    </Link>
                  );

                  if (!collapsed) {
                    return linkEl;
                  }

                  return (
                    <Tooltip key={`${group.module}-${item.name}`}>
                      <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                      <TooltipContent side="right">{item.name}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </nav>
        </TooltipProvider>
      </div>

      <div className="border-t border-rail-border p-2.5">
        <LogoutButton
          collapsed={collapsed}
          className="border-rail-border text-rail-muted hover:border-status-danger/50 hover:bg-status-danger/15 hover:text-rail-foreground"
        />
      </div>
    </aside>
  );
}
