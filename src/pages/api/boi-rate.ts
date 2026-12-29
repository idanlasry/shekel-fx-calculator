// GET /api/boi-rate?currency=EUR&date=2026-11-20
// Server-side relay to the Bank of Israel API (the BOI API sends no CORS headers,
// so the browser cannot call it directly).
import type { APIRoute } from "astro";
import {
  LOOKBACK_DAYS,
  addDays,
  boiUrl,
  isCurrency,
  isIsoDate,
  parseBoiCsv,
  pickRate,
  todayInIsrael,
} from "../../lib/fx";

export const prerender = false; // must run on request, not at build time

const json = (body: unknown, status = 200, cache = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache },
  });

export const GET: APIRoute = async ({ url }) => {
  const currency = url.searchParams.get("currency")?.toUpperCase();
  const date = url.searchParams.get("date");

  if (!isCurrency(currency)) return json({ error: "currency must be USD or EUR" }, 400);
  if (!isIsoDate(date)) return json({ error: "date must be YYYY-MM-DD" }, 400);
  const today = todayInIsrael();
  if (date > today) return json({ error: "date is in the future" }, 400);

  const from = addDays(date, -LOOKBACK_DAYS);
  const source = boiUrl(currency, from, date);

  let text: string;
  try {
    const res = await fetch(source, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return json({ error: `Bank of Israel API returned ${res.status}` }, 502);
    text = await res.text();
  } catch {
    return json({ error: "Bank of Israel API unreachable" }, 502);
  }

  let hit;
  try {
    hit = pickRate(parseBoiCsv(text), date);
  } catch {
    return json({ error: "Unexpected response from Bank of Israel API" }, 502);
  }
  if (!hit) return json({ error: `No BOI rate in the ${LOOKBACK_DAYS} days up to ${date}` }, 404);

  // Past dates never change -> cache long at the edge. Today can still change
  // (rate is published ~15:30 Israel time) -> cache 10 minutes.
  const cache =
    date < today
      ? "public, s-maxage=86400, stale-while-revalidate=604800"
      : "public, s-maxage=600";

  return json(
    {
      currency,
      requestedDate: date,
      rateDate: hit.date,
      boiRate: hit.rate,
      fallback: hit.date !== date,
      source: boiUrl(currency, hit.date, hit.date),
    },
    200,
    cache,
  );
};
