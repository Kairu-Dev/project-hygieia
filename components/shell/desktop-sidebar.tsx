"use client";

import Link from "next/link";
import { Activity, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/utils";
import { isNavItemActive, type NavGroup } from "./nav-config";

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
  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "hidden lg:flex lg:shrink-0 flex-col border-r border-rail-border bg-rail-background text-rail-foreground transition-[width] duration-150 ease-out",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center border-b border-rail-border px-3",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            collapsed && "justify-center"
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <span
            className={cn(
              "text-base font-semibold tracking-tight text-rail-foreground",
              collapsed && "sr-only"
            )}
          >
            Hygieia
          </span>
        </Link>

        {!collapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar (Ctrl+B)"
            className="h-8 w-8 text-rail-muted hover:bg-rail-accent hover:text-rail-foreground"
          >
            <PanelLeftClose className="size-4" />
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
            <PanelLeftOpen className="size-4" />
          </Button>
        </div>
      )}

      <ScrollArea className="flex-1 py-3">
        <TooltipProvider delayDuration={200}>
          <nav className="space-y-5 px-2">
            {groups.map((group) => (
              <div key={group.module} className="space-y-1">
                {!collapsed && (
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-rail-muted">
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
                        "flex min-h-[38px] items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-rail-active-bg text-rail-active-fg"
                          : "text-rail-muted hover:bg-rail-accent hover:text-rail-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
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
      </ScrollArea>

      <div className="border-t border-rail-border p-2.5">
        <LogoutButton
          collapsed={collapsed}
          className="border-rail-border text-rail-muted hover:border-status-danger/50 hover:bg-status-danger/15 hover:text-rail-foreground"
        />
      </div>
    </aside>
  );
}
