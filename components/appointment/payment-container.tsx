import db from "@/lib/db";
import { Table } from "../tables/table";
import { Payment } from "@prisma/client";
import { format } from "date-fns";
import { ViewAction } from "../action-options";
import { checkRole } from "@/utils/roles";
import { ActionDialog } from "../action-dialog-admin";
import { PhilippinePeso } from "lucide-react";

const columns = [
  {
    header: "No",
    key: "id",
  },
  {
    header: "Bill Date",
    key: "bill_date",
    className: "",
  },
  {
    header: "Payment Date",
    key: "pay_date",
    className: "hidden md:table-cell",
  },
  {
    header: "Total",
    key: "total",
    className: "",
  },
  {
    header: "Discount",
    key: "discount",
    className: "hidden xl:table-cell",
  },
  {
    header: "Payable",
    key: "payable",
    className: "hidden xl:table-cell",
  },
  {
    header: "Paid",
    key: "paid",
    className: "hidden xl:table-cell",
  },
  {
    header: "Actions",
    key: "action",
  },
];

export const PaymentsContainer = async ({
  patientId,
}: {
  patientId: string;
}) => {
  const data = await db.payment.findMany({
    where: { patient_id: patientId },
  });

  if (!data) return null;
  const isAdmin = await checkRole("ADMIN");

  const renderRow = (item: Payment) => {
    return (
      <tr
        key={item.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          #{item?.id}
        </td>
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          {format(item?.bill_date, "MMM d, yyyy")}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {item?.payment_date ? format(item.payment_date, "MMM d, yyyy") : "Unpaid"}
        </td>
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs font-medium text-foreground">
          ₱{item?.total_amount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground xl:table-cell">
          ₱{item?.discount.toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs font-medium text-foreground xl:table-cell">
          ₱{(item?.total_amount - item?.discount).toFixed(2)}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-foreground xl:table-cell">
          ₱{item?.amount_paid.toFixed(2)}
        </td>
        <td className="py-3">
          <div className="flex items-center gap-2">
            <ViewAction href={`/record/payments/${item?.appointment_id}`} />
            {isAdmin && (
              <ActionDialog
                type="delete"
                deleteType="payment"
                id={item?.id.toString()}
              />
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Payment Records
        </h2>
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 py-1.5">
          <PhilippinePeso className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="font-clinical text-sm font-semibold text-foreground">
            {data?.length ?? 0}
          </span>
          <span className="text-xs text-muted-foreground">total payments</span>
        </div>
      </div>

      <Table columns={columns} renderRow={renderRow} data={data} />
    </div>
  );
};