import * as React from "react";
import { cn } from "@/lib/utils";

export interface DataTablePaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  footerActions?: React.ReactNode;
}

export interface DataTableShellProps
  extends React.HTMLAttributes<HTMLDivElement> {
  toolbar?: React.ReactNode;
  emptyState?: React.ReactNode;
  isEmpty?: boolean;
  pagination?: DataTablePaginationMeta;
}

export function DataTableShell({
  toolbar,
  emptyState,
  isEmpty = false,
  pagination,
  className,
  children,
  ...props
}: DataTableShellProps) {
  const safePageSize = pagination ? Math.max(1, pagination.pageSize) : 1;
  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.totalItems / safePageSize))
    : 1;
  const safePage = pagination
    ? Math.min(Math.max(1, pagination.page), totalPages)
    : 1;
  const start =
    pagination && pagination.totalItems > 0
      ? (safePage - 1) * safePageSize + 1
      : 0;
  const end = pagination
    ? Math.min(pagination.totalItems, safePage * safePageSize)
    : 0;

  return (
    <div
      className={cn(
        "data-table h-fit min-w-0 overflow-hidden rounded-2xl border border-border bg-card",
        className
      )}
      {...props}
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 print-hidden">
          {toolbar}
        </div>
      ) : null}

      {isEmpty && emptyState ? (
        <div className="p-6">{emptyState}</div>
      ) : (
        <div className="w-full overflow-x-auto print:overflow-visible">{children}</div>
      )}

      {pagination ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-subtle/60 px-4 py-2.5 text-xs text-muted-foreground print-hidden">
          <span className="font-clinical whitespace-nowrap">
            {pagination.totalItems === 0
              ? "Showing 0 of 0"
              : `Showing ${start}-${end} of ${pagination.totalItems} · Page ${safePage} of ${totalPages}`}
          </span>
          {pagination.footerActions ? (
            <div className="flex items-center gap-2">{pagination.footerActions}</div>
          ) : pagination.onPrevPage || pagination.onNextPage ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={pagination.onPrevPage}
                disabled={pagination.page <= 1}
                className="min-h-[36px] rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-45"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={pagination.onNextPage}
                disabled={pagination.page >= totalPages}
                className="min-h-[36px] rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-45"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
