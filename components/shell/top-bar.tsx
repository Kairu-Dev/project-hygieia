"use client";

import { useSyncExternalStore } from "react";
import { useAuth, UserButton } from "@clerk/nextjs";
import { Activity, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";

interface TopBarProps {
  pathname: string | null;
  onOpenTabletDrawer: () => void;
}

const emptySubscribe = () => () => {};

function formatRouteHeader(pathname: string | null): {
  title: string;
  breadcrumbs: string[];
} {
  if (!pathname || pathname === "/") {
    return { title: "Overview", breadcrumbs: [] };
  }
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => segment.replace(/-/g, " "));
  const titleIndex = segments.length - 1 > 2 ? 2 : segments.length - 1;
  const title = segments[titleIndex] || "Overview";
  return { title, breadcrumbs: segments };
}

export function TopBar({ pathname, onOpenTabletDrawer }: TopBarProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { userId } = useAuth();
  const { title, breadcrumbs } = formatRouteHeader(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenTabletDrawer}
          aria-label="Open navigation menu"
          className="hidden h-9 w-9 text-muted-foreground hover:text-foreground md:inline-flex lg:hidden"
        >
          <Menu className="size-5" />
        </Button>

        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground md:hidden">
          <Activity className="size-4" aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold capitalize tracking-tight text-foreground sm:text-lg">
            {title}
          </h1>
          {breadcrumbs.length > 1 && (
            <p className="hidden truncate text-xs capitalize text-muted-foreground sm:block">
              {breadcrumbs.join(" / ")}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <ModeToggle />
        <div className="flex items-center">
          {isMounted && userId ? (
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-8 w-8",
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
