import { NextResponse } from "next/server";

export const runtime = "nodejs";

import path from "node:path";
import fs from "node:fs";
import * as XLSX from "xlsx";

import type {
  BaseHolding,
  EnrichedHolding,
  PortfolioSnapshot,
  SectorGroup,
} from "@/lib/portfolioTypes";

import { fetchQuotes } from "@/lib/financeApi";

function readPortfolioFromExcel(): BaseHolding[] {
  const workbookPath = path.join(process.cwd(), "data", "portfolio.xlsx");

  if (!fs.existsSync(workbookPath)) {
    throw new Error("Missing data/portfolio.xlsx");
  }

  const fileBuffer = fs.readFileSync(workbookPath);
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: null });

  const holdings: BaseHolding[] = [];

  let currentSector = "Unknown";

  for (let i = 0; i < rows.length; i++) {
  const row = rows[i];

  const name = row.__EMPTY_1;
  const price = Number(row.__EMPTY_2);
  const qty = Number(row.__EMPTY_3);
  const symbol = row.__EMPTY_6;

  if (!name) continue;

  const trimmedName = name.toString().trim();

  if (
    trimmedName === "Consumer" ||
    trimmedName === "Power" ||
    trimmedName === "Pipe Sector" ||
    trimmedName === "Others"
  ) {
    currentSector = trimmedName;
    continue;
  }

  if (isNaN(price) || isNaN(qty)) continue;

  holdings.push({
    id: `${trimmedName}-${i}`,
    symbol: symbol ? symbol.toString().trim() : trimmedName,
    name: trimmedName,
    exchange: "NSE",
    sector: currentSector,
    purchasePrice: price,
    quantity: qty,
  });
}

  return holdings;
}

function enrichWithStaticMetrics(base: BaseHolding[]): EnrichedHolding[] {
  const totalInvestment = base.reduce(
    (sum, holding) => sum + holding.purchasePrice * holding.quantity,
    0
  );

  return base.map((holding) => {
    const investment = holding.purchasePrice * holding.quantity;

    return {
      ...holding,
      investment,
      portfolioWeight: totalInvestment > 0 ? investment / totalInvestment : 0,
      presentValue: null,
      gainLoss: null,
      live: {
        cmp: null,
        peRatio: null,
        latestEarnings: null,
      },
    };
  });
}

function groupBySector(holdings: EnrichedHolding[]): SectorGroup[] {
  const map = new Map<string, EnrichedHolding[]>();

  for (const h of holdings) {
    const key = h.sector || "Unknown";
    const arr = map.get(key) || [];
    arr.push(h);
    map.set(key, arr);
  }

  return Array.from(map.entries()).map(([sector, sectorHoldings]) => {
    const investment = sectorHoldings.reduce(
      (sum, h) => sum + h.investment,
      0
    );

    const presentValueSum = sectorHoldings.reduce((sum, h) => {
      if (h.presentValue == null) return sum;
      return sum + h.presentValue;
    }, 0);

    const hasPresentValues = sectorHoldings.some(
      (h) => h.presentValue != null
    );

    const presentValue = hasPresentValues ? presentValueSum : null;

    const gainLoss =
      presentValue != null ? presentValue - investment : null;

    return {
      sector,
      holdings: sectorHoldings,
      totals: {
        investment,
        presentValue,
        gainLoss,
      },
    };
  });
}

export async function GET() {
  console.log("Portfolio API called");
  try {
    const base = readPortfolioFromExcel();

    const enriched = enrichWithStaticMetrics(base);

    const quotes = await fetchQuotes(
      enriched.map((h) => ({
        symbol: h.symbol,
        exchange: h.exchange,
      }))
    );

    const quoteMap = new Map(
      quotes.map((q) => [`${q.symbol}-${q.exchange}`, q])
    );

    const withLive = enriched.map<EnrichedHolding>((holding) => {
      const key = `${holding.symbol}-${holding.exchange}`;
      const quote = quoteMap.get(key);

      const cmp = quote?.cmp ?? null;
      const peRatio = quote?.peRatio ?? null;
      const latestEarnings = quote?.latestEarnings ?? null;

      const presentValue =
        cmp != null ? cmp * holding.quantity : null;

      const gainLoss =
        presentValue != null
          ? presentValue - holding.investment
          : null;

      return {
        ...holding,
        presentValue,
        gainLoss,
        live: {
          cmp,
          peRatio,
          latestEarnings,
        },
      };
    });

    const groups = groupBySector(withLive);

    const totalInvestment = withLive.reduce(
      (sum, h) => sum + h.investment,
      0
    );

    const totalPresentValueRaw = withLive.reduce((sum, h) => {
      if (h.presentValue == null) return sum;
      return sum + h.presentValue;
    }, 0);

    const hasPresentValues = withLive.some((h) => h.presentValue != null);

    // Only report a total present value when we have at least one
    // live CMP; otherwise keep this null so the UI can gracefully
    // fall back to the invested amount instead of showing 0.
    const totalPresentValue = hasPresentValues ? totalPresentValueRaw : null;

    const totalGainLoss =
      totalPresentValue != null
        ? totalPresentValue - totalInvestment
        : null;

    const snapshot: PortfolioSnapshot = {
      asOf: new Date().toISOString(),
      totalInvestment,
      totalPresentValue,
      totalGainLoss,
      groups,
    };

    return NextResponse.json(snapshot);
  } catch (error) {
    console.error("Portfolio API error", error);

    return NextResponse.json(
      { message: "Unable to build portfolio snapshot" },
      { status: 500 }
    );
  }
}