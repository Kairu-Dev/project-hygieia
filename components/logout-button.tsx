"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface LogoutButtonProps {
  collapsed?: boolean;
  className?: string;
}

export const LogoutButton = ({
  collapsed = false,
  className,
}: LogoutButtonProps) => {
  const { signOut } = useClerk();

  const button = (
    <Button
      type="button"
      variant="outline"
      onClick={() => signOut({ redirectUrl: "/sign-in" })}
      aria-label="Logout"
      className={cn(
        "min-h-[44px] w-full justify-start gap-2.5 border-border bg-transparent text-muted-foreground transition-colors duration-150 hover:border-status-danger/40 hover:bg-status-danger-subtle hover:text-status-danger-foreground",
        collapsed && "justify-center px-0",
        className
      )}
    >
      <LogOut className="size-4 shrink-0" />
      {!collapsed && <span className="truncate text-sm font-medium">Logout</span>}
    </Button>
  );

  if (!collapsed) {
    return button;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="right">Logout</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default LogoutButton;
