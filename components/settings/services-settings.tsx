import { getServices } from "@/utils/services/admin";
import { Services } from "@prisma/client";
import { DatabaseIcon } from "lucide-react";
import {
  DataTableShell,
  EmptyState,
  StatusBadge,
} from "@/components/primitives";
import { Table } from "../tables/table";
import { AddService } from "../dialogs/add-services";
import { checkRole } from "@/utils/roles";
import { ActionDialog } from "../action-dialog-admin";

const columns = [
  {
    header: "ID",
    key: "id",
    className: "hidden md:table-cell",
  },
  {
    header: "Service Name",
    key: "name",
  },
  {
    header: "Price",
    key: "price",
    className: "hidden md:table-cell",
  },
  {
    header: "Description",
    key: "description",
    className: "hidden xl:table-cell",
  },
  {
    header: "Actions",
    key: "action",
  },
];

export const ServiceSettings = async () => {
  const { data } = await getServices();
  const isAdmin = await checkRole("ADMIN");
  const rows = data ?? [];

  const renderRow = (item: Services) => (
    <tr
      key={item.id}
      className="border-b border-border/70 text-sm transition-colors hover:bg-surface-subtle/50 last:border-b-0"
    >
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
        #{item?.id}
      </td>
      <td className="py-3 pr-3 font-medium text-foreground">
        {item.service_name}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
        ₱{item?.price?.toFixed(2)}
      </td>
      <td className="hidden max-w-md py-3 pr-3 text-muted-foreground xl:table-cell">
        <p className="line-clamp-1">{item.description}</p>
      </td>
      <td className="py-3">
        {isAdmin && (
          <ActionDialog
            type="delete"
            id={item.id.toString()}
            deleteType="service"
          />
        )}
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <DatabaseIcon className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-foreground">
              Services
            </h2>
            <StatusBadge variant="info" dot>
              {rows.length} total
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage clinical services and standard PHP pricing.
          </p>
        </div>
        {isAdmin && <AddService />}
      </div>

      <DataTableShell
        isEmpty={rows.length === 0}
        emptyState={
          <EmptyState
            icon={<DatabaseIcon className="size-6" />}
            title="No services configured"
            description="Add billable clinic services to populate invoicing options."
          />
        }
      >
        <div className="px-4 py-2 sm:px-5">
          <Table columns={columns} renderRow={renderRow} data={rows} />
        </div>
      </DataTableShell>
    </div>
  );
};
