import { FileSearch } from "lucide-react";

export const NoDataFound = ({ note }: { note?: string }) => {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface-subtle text-muted-foreground">
        <FileSearch className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">
        {note || "No records found"}
      </p>
    </div>
  );
};