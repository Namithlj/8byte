import axios from "axios";
import * as cheerio from "cheerio";

export interface QuoteInput {
  symbol: string;
  exchange: "NSE" | "BSE";
}

export interface QuoteResult {
  symbol: string;
  exchange: "NSE" | "BSE";
  cmp: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
}

function buildYahooSymbol(symbol: string, exchange: "NSE" | "BSE"): string {
  // Yahoo finance uses ".NS" / ".BO" suffices for Indian exchanges.
  if (exchange === "NSE") return `${symbol}.NS`;
  if (exchange === "BSE") return `${symbol}.BO`;
  return symbol;
}

async function fetchYahooQuote(
  symbol: string,
  exchange: "NSE" | "BSE",
): Promise<number | null> {
  const yahooSymbol = buildYahooSymbol(symbol, exchange);
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
    yahooSymbol,
  )}`;

  try {
    // Rely on Yahoo's public quote endpoint without custom headers.
    // This endpoint is unofficial and may change or become rate-limited.
    const response = await axios.get(url);
    const quote = response.data?.quoteResponse?.result?.[0];
    const rawPrice =
      quote?.regularMarketPrice ??
      quote?.postMarketPrice ??
      quote?.preMarketPrice ??
      quote?.previousClose ??
      null;

    // Ensure we always return a proper number or null.
    const price =
      typeof rawPrice === "number"
        ? rawPrice
        : rawPrice != null
          ? Number(rawPrice)
          : null;

    if (price == null || Number.isNaN(price)) {
      console.warn(
        "Yahoo quote missing/invalid price",
        yahooSymbol,
        JSON.stringify(quote),
      );
      return null;
    }

    console.log("Yahoo Quote:", yahooSymbol, price);
    return price;
  } catch (error: any) {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      console.warn(
        "Yahoo quote request unauthorized/forbidden for",
        yahooSymbol,
        "status:",
        status,
      );
    } else {
      console.error("Failed to fetch Yahoo quote", yahooSymbol, error);
    }
    return null;
  }
}

async function fetchGoogleStats(
  symbol: string,
  exchange: "NSE" | "BSE",
): Promise<{
  cmpFromGoogle: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
}> {
  // Google Finance HTML page – this is unofficial and can break any time.
  const exchangeCode = exchange === "NSE" ? "NSE" : "BOM";
  const url = `https://www.google.com/finance/quote/${encodeURIComponent(
    symbol,
  )}:${exchangeCode}`;

  try {
    const response = await axios.get(url);
    const html = response.data as string;
    const $ = cheerio.load(html);

    // Try to infer CMP from the first Rupee price on the page.
    // This is heuristic and may break if Google changes layout, but
    // it's acceptable as a fallback source.
    let cmpFromGoogle: number | null = null;
    const rupeeMatch = html.match(/₹\s*([\d,]+(?:\.\d+)?)/);
    if (rupeeMatch) {
      const numeric = parseFloat(rupeeMatch[1].replace(/,/g, ""));
      if (!Number.isNaN(numeric)) {
        cmpFromGoogle = numeric;
      }
    }

    // P/E ratio – Google renders this in a labelled stats grid. We look up by label text.
    let peRatio: number | null = null;
    $("div[role='row']").each((_, row) => {
      const label = $(row).find("div[role='gridcell']").first().text().trim();
      const value = $(row).find("div[role='gridcell']").last().text().trim();
      if (!label || !value) return;
      if (/p\/e/i.test(label)) {
        const numeric = parseFloat(value.replace(/,/g, ""));
        if (!Number.isNaN(numeric)) {
          peRatio = numeric;
        }
      }
    });

    // Latest earnings – there is no single canonical place, so we deliberately keep this
    // simple and resilient: we try to pick up any text snippet that looks like "Qx YYYY" etc.
    let latestEarnings: string | null = null;
    const earningsCandidate = $("body").text().match(/Q[1-4]\s+20\d{2}/);
    if (earningsCandidate) {
      latestEarnings = earningsCandidate[0];
    }

    return { cmpFromGoogle, peRatio, latestEarnings };
  } catch {
    return { cmpFromGoogle: null, peRatio: null, latestEarnings: null };
  }
}

export async function fetchQuotes(
  inputs: QuoteInput[],
): Promise<QuoteResult[]> {
  const tasks = inputs.map(async (item) => {
    const [yahooCmp, googleStats] = await Promise.all([
      fetchYahooQuote(item.symbol, item.exchange),
      fetchGoogleStats(item.symbol, item.exchange),
    ]);

    // Prefer Yahoo for CMP, fall back to Google Finance heuristic when
    // Yahoo is unavailable or blocked.
    const cmp = yahooCmp ?? googleStats.cmpFromGoogle;

    return {
      symbol: item.symbol,
      exchange: item.exchange,
      cmp,
      peRatio: googleStats.peRatio,
      latestEarnings: googleStats.latestEarnings,
    };
  });

  return Promise.all(tasks);
}

