"use client";

import { useEffect, useState } from "react";
import type { PortfolioSnapshot } from "@/lib/portfolioTypes";
import { PortfolioTable } from "@/components/PortfolioTable";
import { SectorSummary } from "@/components/SectorSummary";

export default function Home() {
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchSnapshot() {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/portfolio", {
        cache: "no-store",
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message =
          typeof body?.message === "string"
            ? body.message
            : "Unable to load portfolio data.";
        throw new Error(message);
      }

      const json = (await response.json()) as PortfolioSnapshot;
      setSnapshot(json);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected error occurred.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSnapshot();

    const interval = setInterval(fetchSnapshot, 15_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-8 text-slate-50">
      <main className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Dynamic Portfolio Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Live snapshot of your holdings with sector-wise allocation and
              real-time CMP, P/E and earnings.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span
              className={`inline-flex items-center rounded-full px-2 py-1 ${
                loading
                  ? "bg-amber-500/10 text-amber-300"
                  : "bg-emerald-500/10 text-emerald-300"
              }`}
            >
              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-current" />
              {loading ? "Refreshing…" : "Live · 15s auto-refresh"}
            </span>
            <span className="hidden sm:inline">
              Last updated:
              {" "}
              {snapshot
                ? new Date(snapshot.asOf).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })
                : "–"}
            </span>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
            <p className="font-medium">Something went wrong while loading the portfolio.</p>
            <p className="mt-1 text-xs opacity-90">
              {error}
            </p>
          </div>
        )}

        <SectorSummary snapshot={snapshot} />

        <section>
          {snapshot ? (
            <PortfolioTable groups={snapshot.groups} />
          ) : (
            <div className="mt-8 flex items-center justify-center text-sm text-slate-400">
              {loading ? "Loading portfolio…" : "No data available yet."}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
