import db from "@/lib/db";
import { calculateDiscount } from "@/utils";
import { getRole } from "@/utils/roles";
import { auth } from "@clerk/nextjs/server";
import { ReceiptText } from "lucide-react";
import { Table } from "../tables/table";
import { PatientBills } from "@prisma/client";
import { format } from "date-fns";

import { Separator } from "../ui/separator";
import { ActionDialog } from "../action-dialog-admin";
import ClientPaymentButton from "../billing-actions";
import { AddBills } from "../dialogs/add-bills";
import { GenerateFinalBills } from "./generate-final-bills";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
 /* eslint-disable */

// Add currency symbol and formatter for Philippine Pesos
const CURRENCY_SYMBOL = "₱";
const formatCurrency = (amount: number) => {
  return `${CURRENCY_SYMBOL}${amount.toFixed(2)}`;
};

const columns = [
  {
    header: "No",
    key: "no",
    className: "hidden md:table-cell",
  },
  {
    header: "Service",
    key: "service",
  },
  {
    header: "Date",
    key: "date",
    className: "",
  },
  {
    header: "Quantity",
    key: "qty",
    className: "hidden md:table-cell",
  },
  {
    header: "Unit Price",
    key: "price",
    className: "hidden md:table-cell",
  },
  {
    header: "Total Cost",
    key: "total",
    className: "",
  },
  {
    header: "Action",
    key: "action",
    className: "hidden xl:table-cell",
  },
];

interface ExtendedBillProps extends PatientBills {
  service: {
    service_name: string;
    id: number;
  };
}
export const BillsContainer = async ({ id }: { id: string }) => {
  const [{ userId }, role] = await Promise.all([auth(), getRole()]);
  const isAdmin = role === "admin";
  const isCashier = role === "cashier";
  const canManageBills = isAdmin || isCashier;
  
  const [data, servicesData] = await Promise.all([
    db.payment.findFirst({
      where: { appointment_id: Number(id) },
      include: {
        patient: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            phone: true,
            email: true,
          },
        },
        bills: {
          include: {
            service: { select: { service_name: true, id: true } },
          },

          orderBy: { created_at: "asc" },
        },
      },
    }),
    db.services.findMany(),
  ]);

  let totalBills = 0;

  // Ensure billData is always an array
  const billData = data?.bills || [];
  
  const discount = data
    ? calculateDiscount({
        amount: data.total_amount || 0,
        discount: data.discount || 0,
      })
    : { finalAmount: 0, discountPercentage: 0 };

  if (billData && billData.length > 0) {
    totalBills = billData.reduce((sum, acc) => sum + acc.total_cost, 0);
  }

  // Pre-calculate values to avoid calculations in JSX
  const totalAmount = data?.total_amount || totalBills || 0;
  const discountAmount = data?.discount || 0;
  const discountPercentage = discount?.discountPercentage || 0;
  const finalAmount = discount?.finalAmount || 0;
  const amountPaid = data?.amount_paid || 0;
  const unpaidAmount = finalAmount - amountPaid;
  const canPayOnline = Boolean(
    data &&
      data.status !== "PAID" &&
      unpaidAmount > 0 &&
      ((role === "patient" && userId && data.patient_id === userId) || canManageBills)
  );

  const renderRow = (item: ExtendedBillProps) => {
    const formattedDate = item?.service_date
      ? format(new Date(item.service_date), "MMM d, yyyy")
      : "N/A";

    return (
      <tr
        key={item.id}
        className="border-b border-border/70 text-sm transition-colors hover:bg-muted/50 last:border-b-0"
      >
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          #{item?.id}
        </td>
        <td className="py-3 pr-3 font-medium text-foreground">
          {item?.service?.service_name || "Unknown Service"}
        </td>
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground">
          {formattedDate}
        </td>
        <td className="hidden py-3 pr-3 font-clinical text-xs text-foreground md:table-cell">
          {item?.quantity || 0}
        </td>
        <td className="hidden whitespace-nowrap py-3 pr-3 font-clinical text-xs text-muted-foreground md:table-cell">
          {formatCurrency(item?.unit_cost || 0)}
        </td>
        <td className="whitespace-nowrap py-3 pr-3 font-clinical text-xs font-medium text-foreground">
          {formatCurrency(item?.total_cost || 0)}
        </td>
        <td className="hidden py-3 xl:table-cell">
          {isAdmin && (
            <ActionDialog
              type="delete"
              id={item?.id?.toString() || ""}
              deleteType="bill"
            />
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 md:flex-row md:items-center">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground sm:text-lg">
            Patient Bills
          </h2>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ReceiptText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span className="font-clinical font-semibold text-foreground">
              {billData?.length || 0}
            </span>
            <span>total records</span>
          </div>
        </div>

        {canManageBills && (
          <div className="flex flex-wrap items-center gap-2">
            <AddBills id={data?.id} appId={id} servicesData={servicesData} />
            <GenerateFinalBills id={data?.id} total_bill={totalBills} />
          </div>
        )}
      </div>

      <Table columns={columns} renderRow={renderRow} data={billData} />

      <Separator />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-border bg-surface-subtle p-3.5">
          <span className="text-xs text-muted-foreground">Total Bill</span>
          <p className="mt-1 font-clinical text-lg font-semibold text-foreground">
            {formatCurrency(totalAmount)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-subtle p-3.5">
          <span className="text-xs text-muted-foreground">Discount</span>
          <p className="mt-1 font-clinical text-lg font-semibold text-status-warning-foreground">
            {formatCurrency(discountAmount)}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              ({discountPercentage.toFixed(1)}%)
            </span>
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-subtle p-3.5">
          <span className="text-xs text-muted-foreground">Payable</span>
          <p className="mt-1 font-clinical text-lg font-semibold text-foreground">
            {formatCurrency(finalAmount)}
          </p>
        </div>
        <VisuallyHidden>
          <div>
            <span>Amount Paid</span>
            <p>{formatCurrency(amountPaid)}</p>
          </div>
        </VisuallyHidden>
        <div className="rounded-md border border-border bg-surface-subtle p-3.5">
          <span className="text-xs text-muted-foreground">Unpaid Amount</span>
          <p className="mt-1 font-clinical text-lg font-semibold text-status-danger-foreground">
            {formatCurrency(unpaidAmount)}
          </p>
        </div>
      </div>

      {canPayOnline && data && (
        <div className="pt-2">
          <ClientPaymentButton payment={data} />
        </div>
      )}
    </div>
  );
};