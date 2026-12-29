// Shared, pure logic for the Shekel FX calculator.
// Used by the API route (server) and the calculator page (browser).

export const CURRENCIES = ["USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const BOI_BASE =
  "https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/EXR/1.0/";
export const LOOKBACK_DAYS = 10;
export const DEFAULT_MARKUP = 0; // optional ₪ added to the BOI rate

export interface RateRow {
  date: string; // YYYY-MM-DD
  rate: number; // ₪ per 1 unit of currency
}

export const isCurrency = (v: unknown): v is Currency =>
  typeof v === "string" && (CURRENCIES as readonly string[]).includes(v);

export const isIsoDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + "T12:00:00Z"));

export function addDays(isoDate: string, n: number): string {
  const d = new Date(isoDate + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Today's date in Israel, YYYY-MM-DD. */
export function todayInIsrael(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
}

/** BOI API URL for one currency and a date range (inclusive). Also used for the "verify" link. */
export function boiUrl(currency: Currency, from: string, to: string): string {
  return `${BOI_BASE}RER_${currency}_ILS?startperiod=${from}&endperiod=${to}&format=csv`;
}

/** Parse BOI SDMX CSV into rows. Uses header names, not column positions. */
export function parseBoiCsv(text: string): RateRow[] {
  const lines = text.trim().split(/\r?\n/);
  const header = (lines.shift() ?? "").split(",");
  const iDate = header.indexOf("TIME_PERIOD");
  const iVal = header.indexOf("OBS_VALUE");
  if (iDate < 0 || iVal < 0) throw new Error("Unexpected BOI CSV format");
  return lines
    .map((l) => l.split(","))
    .filter((c) => c[iVal] && !isNaN(Number(c[iVal])))
    .map((c) => ({ date: c[iDate], rate: Number(c[iVal]) }));
}

/** Rate on the date; if none (weekend/holiday/not yet published), the last one before it. */
export function pickRate(rows: RateRow[], date: string): RateRow | null {
  const ok = rows.filter((r) => r.date <= date).sort((a, b) => (a.date < b.date ? -1 : 1));
  return ok.length ? ok[ok.length - 1] : null;
}

/** ₪ amount → foreign amount at (BOI rate + markup). */
export function convert(ils: number, boiRate: number, markup = DEFAULT_MARKUP) {
  const rateUsed = Number((boiRate + markup).toFixed(4));
  return { rateUsed, foreign: ils / rateUsed };
}
