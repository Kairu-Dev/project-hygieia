"use client";

import { EllipsisVertical } from "lucide-react";
import Link from "next/link";
import React from "react";

import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export const ActionOptions = ({ children }: { children: React.ReactNode }) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="More actions"
          className="h-8 w-8 rounded-md"
        >
          <EllipsisVertical className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 space-y-3 rounded-lg border border-border bg-popover p-3 text-popover-foreground">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Actions
        </p>
        {children}
      </PopoverContent>
    </Popover>
  );
};

export const ViewAction = ({
  href,
  disabled = false,
}: {
  href: string;
  disabled?: boolean;
}) => {
  if (disabled) {
    return (
      <Button size="sm" variant="outline" disabled className="h-8 px-2.5 text-xs">
        View
      </Button>
    );
  }

  return (
    <Button asChild size="sm" variant="outline" className="h-8 px-2.5 text-xs">
      <Link href={href}>View</Link>
    </Button>
  );
};

export const ViewActionButton = () => {
  return (
    <Button type="button" size="sm" variant="outline" className="h-8 px-2.5 text-xs">
      View
    </Button>
  );
};