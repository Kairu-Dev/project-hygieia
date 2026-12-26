import React from "react";
/* eslint-disable */

interface TableProps {
  columns: { header: string; key: string; className?: string }[];
  renderRow: (item: any) => React.ReactNode;
  data: any[];
}

export const Table = ({ columns, renderRow, data }: TableProps) => {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {columns.map(({ header, key, className }) => (
              <th key={key} className={`py-2.5 pr-3 font-medium ${className ?? ""}`}>
                {header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data?.length < 1 && (
            <tr>
              <td
                colSpan={columns.length}
                className="py-10 text-center text-sm text-muted-foreground"
              >
                No records found
              </td>
            </tr>
          )}

          {data?.length > 0 &&
            data.map((item, id) => renderRow({ ...item, index: id }))}
        </tbody>
      </table>
    </div>
  );
};