"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  MagnifyingGlass,
  Moon,
  SidebarSimple,
  Sun,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { NavGroup } from "./nav-config";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: NavGroup[];
  onToggleSidebar: () => void;
}

interface PaletteAction {
  id: string;
  label: string;
  group: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  groups,
  onToggleSidebar,
}: CommandPaletteProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <CommandPaletteBody
          onClose={() => onOpenChange(false)}
          groups={groups}
          onToggleSidebar={onToggleSidebar}
        />
      ) : null}
    </Dialog>
  );
}

interface CommandPaletteBodyProps {
  onClose: () => void;
  groups: NavGroup[];
  onToggleSidebar: () => void;
}

function CommandPaletteBody({
  onClose,
  groups,
  onToggleSidebar,
}: CommandPaletteBodyProps) {
  const router = useRouter();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const isDark = (resolvedTheme ?? theme) === "dark";

  const actions = React.useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = groups.flatMap((group) =>
      group.items.map((item) => {
        const Icon = item.icon;
        return {
          id: `${group.module}-${item.href}`,
          label: item.name,
          group: group.label,
          icon: <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />,
          onSelect: () => {
            onClose();
            router.push(item.href);
          },
        };
      })
    );

    const utilityActions: PaletteAction[] = [
      {
        id: "action-toggle-theme",
        label: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
        group: "Workspace",
        icon: isDark ? (
          <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
        ),
        onSelect: () => {
          setTheme(isDark ? "light" : "dark");
          onClose();
        },
      },
      {
        id: "action-toggle-sidebar",
        label: "Toggle Navigation Rail (Ctrl+B)",
        group: "Workspace",
        icon: <SidebarSimple className="h-4 w-4 shrink-0" aria-hidden="true" />,
        onSelect: () => {
          onToggleSidebar();
          onClose();
        },
      },
    ];

    return [...navActions, ...utilityActions];
  }, [groups, isDark, onClose, onToggleSidebar, router, setTheme]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  const clampedIndex =
    filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (event.key === "Enter" && clampedIndex >= 0) {
      event.preventDefault();
      filtered[clampedIndex]?.onSelect();
    }
  };

  return (
    <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
          <DialogDescription>
            Jump to permitted workspace routes or toggle workspace controls.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <MagnifyingGlass
            className="h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to workspace or action..."
            aria-label="Search commands"
            aria-activedescendant={
              clampedIndex >= 0 ? `cmd-option-${filtered[clampedIndex].id}` : undefined
            }
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="hidden rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-clinical text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No matching commands found.
            </p>
          ) : (
            <ul role="listbox" aria-label="Available commands" className="space-y-0.5">
              {filtered.map((action, index) => {
                const isSelected = index === clampedIndex;
                return (
                  <li key={action.id} role="presentation">
                    <button
                      id={`cmd-option-${action.id}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={action.onSelect}
                      className={cn(
                        "flex min-h-[40px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                        isSelected && "bg-accent"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="text-muted-foreground">{action.icon}</span>
                        <span className="truncate font-medium">{action.label}</span>
                      </span>
                      <span className="shrink-0 font-clinical text-[10px] uppercase tracking-wider text-muted-foreground">
                        {action.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
  );
}
