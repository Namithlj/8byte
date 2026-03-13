## Dynamic Portfolio Dashboard

This project implements a full‑stack portfolio dashboard using **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and a simple **Node.js backend** powered by Next API routes.

It is designed around the case study requirements from **Octa Byte AI Pvt Ltd**:

- Reads the core portfolio from an **Excel workbook**.
- Fetches **live CMP** from _Yahoo Finance_ and **P/E ratio + latest earnings** from _Google Finance_ using **unofficial endpoints / scraping**.
- Computes **investment**, **present value**, **gain / loss**, and **portfolio weights** for each holding.
- Groups holdings by **sector**, with sector‑wise and portfolio‑level summaries.
- Refreshes live metrics automatically every **15 seconds** and highlights gains/losses visually.

### 1. Local setup

```bash
cd portfolio-dashboard
npm install
npm run dev
```

The app will be available on `http://localhost:3000`.

### 2. Preparing the Excel file

Place your portfolio workbook at:

- `data/portfolio.xlsx`

The first worksheet is read and is expected to have the following column names in the header row:

- **Sector** – e.g. `Financials`, `IT`, `Energy`.
- **Name** – friendly name for the stock.
- **Symbol** – exchange symbol (without suffixes; e.g. `HDFCBANK`, `INFY`).
- **Exchange** – either `NSE` or `BSE`.
- **PurchasePrice** – numeric purchase price per share.
- **Quantity** – number of shares.

Additional columns are ignored by the loader so you can keep your original sheet layout.

### 3. API strategy

- The backend lives under `app/api/portfolio/route.ts`.
- It loads the Excel workbook using the **`xlsx`** library, maps each row into a strongly‑typed `BaseHolding`, and computes static fields such as:
  - **Investment** (`purchasePrice × quantity`)
  - **Portfolio weight** (share of total investment)
- For each holding, it calls helper functions from `lib/financeApi.ts`:
  - **Yahoo Finance**: hits the undocumented quote endpoint `https://query1.finance.yahoo.com/v7/finance/quote` with symbols like `HDFCBANK.NS` / `TCS.NS` / `RELIANCE.BO` to obtain the current market price (`regularMarketPrice`).
  - **Google Finance**: fetches the HTML quote page `https://www.google.com/finance/quote/{SYMBOL}:{EXCHANGE}` and parses the DOM with **cheerio** to locate the **P/E ratio** and a simple **latest earnings** hint.
- All calls are wrapped in `try/catch`. When an upstream source fails or the DOM structure changes, the API degrades gracefully and returns `null` for the affected fields instead of failing the entire request.
- The API returns a consolidated `PortfolioSnapshot` with:
  - Overall totals.
  - Per‑sector `SectorGroup`s.
  - Per‑holding `EnrichedHolding`s including live metrics.

> **Note on unofficial APIs:** both Yahoo and Google Finance are used via undocumented endpoints / scraping, which may break without notice or be rate‑limited. The implementation keeps the surface area small and encapsulated inside `lib/financeApi.ts` to make future fixes straightforward.

### 4. Frontend behaviour

- The main dashboard lives in `app/page.tsx` and runs as a client component to support **polling** and **interactivity**.
- It calls `/api/portfolio` on load and then re‑fetches every **15 seconds** via `setInterval`.
- The data is rendered in two layers:
  - **SectorSummary** (`components/SectorSummary.tsx`)
    - Shows total investment, present value, and unrealised P&L.
    - Renders a simple **Recharts area chart** to visualise sector allocations.
  - **PortfolioTable** (`components/PortfolioTable.tsx`)
    - Uses **`@tanstack/react-table`** for a flexible table with sorting and grouping.
    - Displays all required columns: particulars, purchase price, quantity, investment, portfolio %, exchange, CMP, present value, gain/loss, P/E, latest earnings.
    - Gain/loss is colour‑coded (**green** for gains, **red** for losses) using Tailwind utility classes.

The layout is responsive and keeps the table scrollable with a sticky header for comfortable use on both laptops and larger displays.

### 5. Error handling and edge cases

- If the Excel file is missing, the API responds with **HTTP 500** and a clear error message.
- If any individual quote request fails (network, rate‑limit, HTML structure change, etc.), only that row’s live fields fall back to `null`.
- The frontend:
  - Shows a subtle loading badge while data is being refreshed.
  - Displays a concise error banner when the API returns an error.
  - Continues to render the last successful snapshot until the next refresh succeeds.

### 6. Things to highlight in an interview

- **Unofficial APIs:** explain why Yahoo/Google do not provide public, supported finance APIs and how the project isolates the brittle scraping logic inside a single module.
- **Asynchronous design:** point out the use of `Promise.all` in `fetchQuotes` for parallel API calls and how this keeps response times acceptable.
- **Data modelling:** walk through the `BaseHolding` → `EnrichedHolding` → `SectorGroup` → `PortfolioSnapshot` pipeline and how it makes the React layer straightforward.
- **Performance considerations:**
  - 15‑second polling interval to stay well below typical rate limits.
  - Possibility of adding server‑side caching (e.g. simple in‑memory cache keyed by symbols) as an incremental improvement.
- **Security:** no API keys are required, and all scraping happens on the server‑side API route, so nothing sensitive is exposed to the browser.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
