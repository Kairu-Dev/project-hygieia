import { getServices } from "@/utils/services/admin";
import { Services } from "@prisma/client";
import { DatabaseIcon } from "lucide-react";

import { Table } from "../tables/table";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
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
 

  const renderRow = (item: Services) => (
    <tr
      key={item.id}
      className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
    >
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
        #{item?.id}
      </td>
      <td className="py-3 pr-3 font-medium text-foreground">{item.service_name}</td>
      <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
        ₱{item?.price?.toFixed(2)}
      </td>
      <td className="hidden max-w-md py-3 pr-3 text-muted-foreground xl:table-cell">
        <p className="line-clamp-1">{item.description}</p>
      </td>
      <td className="py-3">
        {isAdmin && (
          <ActionDialog type="delete" id={item.id.toString()} deleteType="service" />
        )}
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <CardHeader className="flex flex-col items-start justify-between gap-4 px-0 pt-0 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <DatabaseIcon className="h-5 w-5 text-primary" aria-hidden="true" />
            <CardTitle className="text-lg font-semibold">Services</CardTitle>
          </div>
          <CardDescription className="mt-1">
            Manage clinical services and standard pricing.
          </CardDescription>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-clinical text-sm font-semibold text-foreground">
              {data?.length ?? 0}
            </span>
            <span>total services</span>
          </div>
        </div>
        {isAdmin && <AddService />}
      </CardHeader>

      <CardContent className="px-0 pb-0">
        <Table columns={columns} renderRow={renderRow} data={data!} />
      </CardContent>
    </div>
  );
};