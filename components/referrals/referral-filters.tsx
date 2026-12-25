"use client";

import { ReferralStatus, ReferralUrgency } from "@prisma/client";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_REFERRAL_FILTERS,
  formatDepartmentName,
  type ReferralFilterState,
} from "./types";

interface ReferralFiltersProps {
  filters: ReferralFilterState;
  departments: string[];
  onChange: (next: ReferralFilterState) => void;
  onReset: () => void;
}

export function ReferralFilters({
  filters,
  departments,
  onChange,
  onReset,
}: ReferralFiltersProps) {
  const hasActiveFilters =
    filters.search !== DEFAULT_REFERRAL_FILTERS.search ||
    filters.status !== DEFAULT_REFERRAL_FILTERS.status ||
    filters.urgency !== DEFAULT_REFERRAL_FILTERS.urgency ||
    filters.department !== DEFAULT_REFERRAL_FILTERS.department;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-subtle p-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search patient, referral #, department, reason..."
          className="bg-background pl-9"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
        <Select
          value={filters.status}
          onValueChange={(value) =>
            onChange({
              ...filters,
              status: value as ReferralFilterState["status"],
            })
          }
        >
          <SelectTrigger className="w-full bg-background lg:w-[145px]" aria-label="Filter by status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value={ReferralStatus.PENDING}>Pending</SelectItem>
            <SelectItem value={ReferralStatus.ACCEPTED}>Accepted</SelectItem>
            <SelectItem value={ReferralStatus.REJECTED}>Rejected</SelectItem>
            <SelectItem value={ReferralStatus.COMPLETED}>Completed</SelectItem>
            <SelectItem value={ReferralStatus.CANCELLED}>Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.urgency}
          onValueChange={(value) =>
            onChange({
              ...filters,
              urgency: value as ReferralFilterState["urgency"],
            })
          }
        >
          <SelectTrigger className="w-full bg-background lg:w-[145px]" aria-label="Filter by urgency">
            <SelectValue placeholder="Urgency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Urgencies</SelectItem>
            <SelectItem value={ReferralUrgency.ROUTINE}>Routine</SelectItem>
            <SelectItem value={ReferralUrgency.URGENT}>Urgent</SelectItem>
            <SelectItem value={ReferralUrgency.EMERGENCY}>Emergency</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.department}
          onValueChange={(value) =>
            onChange({ ...filters, department: value })
          }
        >
          <SelectTrigger className="w-full bg-background lg:w-[160px]" aria-label="Filter by department">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {formatDepartmentName(dept)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
            className="min-h-[40px] gap-1.5"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset filters
          </Button>
        )}
      </div>
    </div>
  );
}
