export type Exchange = "NSE" | "BSE";

export interface BaseHolding {
  id: string;
  symbol: string;
  name: string;
  exchange: Exchange;
  sector: string;
  purchasePrice: number;
  quantity: number;
}

export interface LiveMetrics {
  cmp: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
}

export interface EnrichedHolding extends BaseHolding {
  investment: number;
  portfolioWeight: number;
  presentValue: number | null;
  gainLoss: number | null;
  live: LiveMetrics;
}

export interface SectorGroup {
  sector: string;
  holdings: EnrichedHolding[];
  totals: {
    investment: number;
    presentValue: number | null;
    gainLoss: number | null;
  };
}

export interface PortfolioSnapshot {
  asOf: string;
  totalInvestment: number;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  groups: SectorGroup[];
}

