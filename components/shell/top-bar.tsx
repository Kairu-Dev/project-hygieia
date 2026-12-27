"use client";

import { useSyncExternalStore } from "react";
import { useAuth, UserButton } from "@clerk/nextjs";
import { List, MagnifyingGlass, Pulse } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";
import { getRoleScrubMeta, resolveBreadcrumb } from "./nav-config";

interface TopBarProps {
  pathname: string | null;
  role: string;
  onOpenTabletDrawer: () => void;
  onOpenCommandPalette?: () => void;
}

const emptySubscribe = () => () => {};

export function TopBar({
  pathname,
  role,
  onOpenTabletDrawer,
  onOpenCommandPalette,
}: TopBarProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { userId } = useAuth();
  const { title, trail } = resolveBreadcrumb(pathname, role);
  const scrub = getRoleScrubMeta(role);

  return (
    <header className="print-hidden sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenTabletDrawer}
          aria-label="Open navigation menu"
          className="hidden h-9 w-9 text-muted-foreground hover:text-foreground md:inline-flex lg:hidden"
        >
          <List className="size-5" />
        </Button>

        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg text-white md:hidden",
            scrub.barClass
          )}
        >
          <Pulse className="size-4" weight="bold" aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
            {title}
          </h1>
          <p className="hidden truncate font-clinical text-[11px] font-medium tracking-wide text-muted-foreground sm:block">
            {trail.join(" / ")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {onOpenCommandPalette ? (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:inline-flex"
          >
            <MagnifyingGlass className="size-3.5" aria-hidden="true" />
            <span>Jump to...</span>
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-clinical text-[10px]">
              ⌘K
            </kbd>
          </button>
        ) : null}

        <span
          className={cn(
            "hidden rounded-full border px-2.5 py-0.5 text-[11px] font-medium xl:inline-flex",
            scrub.badgeClass
          )}
        >
          {scrub.label}
        </span>

        <ModeToggle />

        <div className="flex items-center">
          {isMounted && userId ? (
            <UserButton
              appearance={{
                elements: {
                  avatarBox: cn("h-8 w-8", scrub.ringClass),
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
