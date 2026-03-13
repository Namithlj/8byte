import type { PortfolioSnapshot } from "@/lib/portfolioTypes";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface SectorSummaryProps {
  snapshot: PortfolioSnapshot | null;
}

function formatCurrency(value: number | null): string {
  if (value == null || Number.isNaN(value)) return "–";
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

export function SectorSummary({ snapshot }: SectorSummaryProps) {
  if (!snapshot) {
    return null;
  }

  const chartData = snapshot.groups.map((group) => ({
    sector: group.sector,
    investment: group.totals.investment,
    presentValue: group.totals.presentValue ?? group.totals.investment,
  }));

  const isGain =
    snapshot.totalGainLoss != null ? snapshot.totalGainLoss >= 0 : null;

  return (
    <section className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Total Investment
        </h2>
        <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {formatCurrency(snapshot.totalInvestment)}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Present Value
        </h2>
        <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {formatCurrency(snapshot.totalPresentValue)}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Unrealised P&L
        </h2>
        <p
          className={`mt-2 text-2xl font-semibold ${
            isGain == null
              ? "text-slate-900 dark:text-slate-50"
              : isGain
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatCurrency(snapshot.totalGainLoss)}
        </p>
      </div>

      <div className="md:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Sector Allocation
        </h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="investment" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="present" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis dataKey="sector" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip
                formatter={(value) =>
                  typeof value === "number" ? formatCurrency(value) : value
                }
                labelStyle={{ fontWeight: 600 }}
              />
              <Area
                type="monotone"
                dataKey="investment"
                stroke="#0f766e"
                fill="url(#investment)"
                name="Investment"
              />
              <Area
                type="monotone"
                dataKey="presentValue"
                stroke="#7c3aed"
                fill="url(#present)"
                name="Present Value"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

