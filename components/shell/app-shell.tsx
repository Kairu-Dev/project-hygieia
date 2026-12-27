"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pulse } from "@phosphor-icons/react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LogoutButton } from "@/components/logout-button";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";
import { ActivePatientProvider } from "./active-patient-context";
import { CommandPalette } from "./command-palette";
import { DesktopSidebar } from "./desktop-sidebar";
import { MobileBottomNav } from "./mobile-bottom-nav";
import {
  getNavForRole,
  getPrimaryMobileNav,
  getRoleScrubMeta,
  isNavItemActive,
  isStaffRole,
} from "./nav-config";
import { PatientTopNav } from "./patient-top-nav";
import { TopBar } from "./top-bar";

const SIDEBAR_STORAGE_KEY = "hygieia:sidebar-collapsed";
const SIDEBAR_CHANGE_EVENT = "hygieia:sidebar-change";

function subscribeSidebarState(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

interface AppShellProps {
  role: string;
  children: ReactNode;
}

export function AppShell({ role, children }: AppShellProps) {
  const pathname = usePathname();
  const normalizedRole = role.trim().toLowerCase();
  const isPatient = !isStaffRole(normalizedRole);
  const isOnboarding =
    pathname === "/patient/registration" ||
    Boolean(pathname?.startsWith("/patient/registration/"));

  const collapsed = useSyncExternalStore(
    subscribeSidebarState,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot
  );
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const navGroups = getNavForRole(normalizedRole);
  const { primary: mobilePrimary, overflowGroups: mobileOverflowGroups } =
    getPrimaryMobileNav(normalizedRole);
  const scrub = getRoleScrubMeta(normalizedRole);

  const toggleCollapsed = useCallback(() => {
    const next = !getSidebarCollapsedSnapshot();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    if (isOnboarding || isPatient) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        toggleCollapsed();
      } else if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOnboarding, isPatient, toggleCollapsed]);

  if (isOnboarding) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
        <header className="print-hidden sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-scrub-patient-surface text-scrub-patient-text">
              <Pulse className="size-4" weight="bold" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-bold tracking-tight text-foreground sm:text-base">
                Project Hygieia
              </span>
              <span className="block truncate font-clinical text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Step 1 of 1 · Patient Onboarding
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ModeToggle />
            <LogoutButton className="w-auto px-3" />
          </div>
        </header>

        <main className="print-expand mx-auto w-full max-w-4xl flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    );
  }

  if (isPatient) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
        <PatientTopNav pathname={pathname} />
        <main className="print-expand mx-auto w-full max-w-[1360px] flex-1 p-5 pb-24 md:p-6 md:pb-6">
          {children}
        </main>
        <MobileBottomNav
          primary={[]}
          overflowGroups={[]}
          pathname={pathname}
          role="patient"
        />
      </div>
    );
  }

  return (
    <ActivePatientProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <DesktopSidebar
          groups={navGroups}
          pathname={pathname}
          role={normalizedRole}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />

        <Sheet open={tabletDrawerOpen} onOpenChange={setTabletDrawerOpen}>
          <SheetContent side="left" className="flex w-72 flex-col p-0">
            <div
              className={cn("h-[3px] w-full shrink-0", scrub.barClass)}
              aria-hidden="true"
            />
            <SheetHeader className="border-b border-border px-4 py-3.5 text-left">
              <SheetTitle className="flex items-center gap-2.5 font-display text-base font-bold">
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-lg text-white",
                    scrub.barClass
                  )}
                >
                  <Pulse className="size-4" weight="bold" aria-hidden="true" />
                </span>
                <span>Hygieia</span>
              </SheetTitle>
              <SheetDescription className="sr-only">
                Role-scoped workspace navigation
              </SheetDescription>
            </SheetHeader>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(
                      item.href,
                      pathname,
                      normalizedRole
                    );
                    return (
                      <Link
                        key={`${group.label}-${item.name}`}
                        href={item.href}
                        onClick={() => setTabletDrawerOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[44px] items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150",
                          active
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="border-t border-border p-3">
              <LogoutButton />
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <div
            className={cn("print-hidden h-[3px] w-full shrink-0 lg:hidden", scrub.barClass)}
            aria-hidden="true"
          />
          <TopBar
            pathname={pathname}
            role={normalizedRole}
            onOpenTabletDrawer={() => setTabletDrawerOpen(true)}
            onOpenCommandPalette={() => setCommandOpen(true)}
          />
          <main className="print-expand flex-1 p-4 pb-20 md:p-6 md:pb-6">
            {children}
          </main>
        </div>

        <MobileBottomNav
          primary={mobilePrimary}
          overflowGroups={mobileOverflowGroups}
          pathname={pathname}
          role={normalizedRole}
        />

        <CommandPalette
          open={commandOpen}
          onOpenChange={setCommandOpen}
          groups={navGroups}
          onToggleSidebar={toggleCollapsed}
        />
      </div>
    </ActivePatientProvider>
  );
}
