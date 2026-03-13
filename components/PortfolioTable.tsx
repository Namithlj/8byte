/* eslint-disable react-hooks/incompatible-library */
"use client";

import {
  flexRender,
  getCoreRowModel,
  getGroupedRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type GroupingState,
  type SortingState,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import type { EnrichedHolding, SectorGroup } from "@/lib/portfolioTypes";

interface PortfolioTableProps {
  groups: SectorGroup[];
}

function formatCurrency(value: number | null): string {
  if (value == null || Number.isNaN(value)) return "–";
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatNumber(value: number | null): string {
  if (value == null || Number.isNaN(value)) return "–";
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

export function PortfolioTable({ groups }: PortfolioTableProps) {
  "use no memo";

  const data = useMemo<EnrichedHolding[]>(
    () => groups.flatMap((g) => g.holdings),
    [groups],
  );

  const [sorting, setSorting] = useState<SortingState>([
    { id: "sector", desc: false },
  ]);
  const [grouping, setGrouping] = useState<GroupingState>(["sector"]);

  const columns = useMemo<ColumnDef<EnrichedHolding>[]>(
    () => [
      {
        accessorKey: "sector",
        header: "Sector",
        cell: (info) => info.getValue<string>(),
      },
      {
        accessorKey: "name",
        header: "Particulars",
        cell: (info) => (
          <div className="flex flex-col">
            <span className="font-medium text-slate-900 dark:text-slate-50">
              {info.row.original.name}
            </span>
            <span className="text-xs text-slate-500">
              {info.row.original.symbol} · {info.row.original.exchange}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "purchasePrice",
        header: "Purchase Price",
        cell: (info) => formatNumber(info.getValue<number>()),
      },
      {
        accessorKey: "quantity",
        header: "Qty",
        cell: (info) => formatNumber(info.getValue<number>()),
      },
      {
        accessorKey: "investment",
        header: "Investment",
        cell: (info) => formatCurrency(info.getValue<number>()),
      },
      {
        accessorKey: "portfolioWeight",
        header: "Portfolio %",
        cell: (info) => {
          const value = info.getValue<number>();
          if (value == null) return "–";
          return `${(value * 100).toFixed(1)}%`;
        },
      },
      {
        accessorKey: "live.cmp",
        id: "cmp",
        header: "CMP",
        cell: (info) => formatNumber(info.row.original.live.cmp),
      },
      {
        accessorKey: "presentValue",
        header: "Present Value",
        cell: (info) => formatCurrency(info.getValue<number | null>()),
      },
      {
        accessorKey: "gainLoss",
        header: "Gain / Loss",
        cell: (info) => {
          const value = info.getValue<number | null>();
          const display = formatCurrency(value);
          if (value == null) return display;

          const isGain = value >= 0;
          const color = isGain
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-rose-600 dark:text-rose-400";

          return <span className={color}>{display}</span>;
        },
      },
      {
        accessorKey: "live.peRatio",
        id: "peRatio",
        header: "P/E Ratio",
        cell: (info) => formatNumber(info.row.original.live.peRatio),
      },
      {
        accessorKey: "live.latestEarnings",
        id: "latestEarnings",
        header: "Latest Earnings",
        cell: (info) => info.row.original.live.latestEarnings ?? "–",
      },
    ],
    [],
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    state: {
      sorting,
      grouping,
    },
    onSortingChange: setSorting,
    onGroupingChange: setGrouping,
    getRowId: (row) => row.id,
    enableGrouping: true,
  });

  const headerGroups = table.getHeaderGroups();
  const rowModel = table.getRowModel();

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="max-h-[70vh] overflow-auto">
        <table className="min-w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50/80 backdrop-blur dark:bg-slate-900/80">
            {headerGroups.map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="border-b border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rowModel.rows.map((row) => {
              const isSubRow = row.depth > 0;
              return (
                <tr
                  key={row.id}
                  className={
                    isSubRow
                      ? "border-b border-slate-100 bg-white/80 hover:bg-slate-50 dark:border-slate-900 dark:bg-slate-950/80 dark:hover:bg-slate-900"
                      : "border-b border-slate-100 bg-slate-50/80 font-semibold text-slate-700 dark:border-slate-900 dark:bg-slate-900/80 dark:text-slate-100"
                  }
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2 align-middle">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

