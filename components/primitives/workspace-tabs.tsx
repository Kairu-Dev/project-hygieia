"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface WorkspaceTabItem {
  id: string;
  label: string;
  href?: string;
  count?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface WorkspaceTabsProps {
  tabs: WorkspaceTabItem[];
  activeTab: string;
  onTabChange?: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function WorkspaceTabs({
  tabs,
  activeTab,
  onTabChange,
  ariaLabel = "Workspace sections",
  className,
}: WorkspaceTabsProps) {
  const tabRefs = React.useRef<Array<HTMLElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const enabledIndices = tabs
      .map((t, i) => (t.disabled ? -1 : i))
      .filter((i) => i !== -1);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let targetPos = -1;

    if (event.key === "ArrowRight") {
      targetPos = (currentPos + 1) % enabledIndices.length;
    } else if (event.key === "ArrowLeft") {
      targetPos =
        (currentPos - 1 + enabledIndices.length) % enabledIndices.length;
    } else if (event.key === "Home") {
      targetPos = 0;
    } else if (event.key === "End") {
      targetPos = enabledIndices.length - 1;
    }

    if (targetPos !== -1) {
      event.preventDefault();
      const targetIndex = enabledIndices[targetPos];
      const nextTab = tabs[targetIndex];
      tabRefs.current[targetIndex]?.focus();
      if (!nextTab.href && onTabChange) {
        onTabChange(nextTab.id);
      }
    }
  };

  const firstEnabledId = tabs.find((t) => !t.disabled)?.id;
  const rovingTabId = tabs.some((t) => t.id === activeTab && !t.disabled)
    ? activeTab
    : firstEnabledId;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex items-center gap-1 overflow-x-auto border-b border-border print-hidden",
        className
      )}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab;
        const isTabbable = tab.id === rovingTabId;
        const sharedClassName = cn(
          "relative inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-[40px]",
          isActive
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground",
          tab.disabled && "pointer-events-none opacity-50"
        );

        const content = (
          <>
            {tab.icon ? (
              <span className="shrink-0" aria-hidden="true">
                {tab.icon}
              </span>
            ) : null}
            <span>{tab.label}</span>
            {typeof tab.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-clinical text-[11px] font-medium",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "bg-surface-subtle text-muted-foreground"
                )}
              >
                {tab.count}
              </span>
            ) : null}
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
              />
            ) : null}
          </>
        );

        if (tab.href) {
          return (
            <Link
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              href={tab.href}
              role="tab"
              aria-selected={isActive}
              aria-disabled={tab.disabled || undefined}
              tabIndex={isTabbable ? 0 : -1}
              onClick={(e) => {
                if (tab.disabled) e.preventDefault();
              }}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={sharedClassName}
            >
              {content}
            </Link>
          );
        }

        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={tab.disabled}
            tabIndex={isTabbable ? 0 : -1}
            onClick={() => onTabChange?.(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={sharedClassName}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
