# Shekel FX Calculator

Converts a shekel payment to USD or EUR at the **Bank of Israel representative rate** for a chosen date, with an optional markup on the rate.

A side project I built as a hobby. **Try it live: [idanlasry.com/tools/fig-fx](https://www.idanlasry.com/tools/fig-fx)**

Astro site with one server route.

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321
npm test           # unit tests for the calculation logic
npm run build      # production build
```

Requires Node 22+.

## How it works

```
Browser (/)  →  /api/boi-rate?currency=EUR&date=2026-11-20  →  Bank of Israel API (edge.boi.gov.il)
```

The page can't call the Bank of Israel directly (their API blocks browser calls, CORS), so the server route does it.

| File | What it does |
|---|---|
| `src/pages/index.astro` | The calculator page (static). |
| `src/pages/api/boi-rate.ts` | Server route: validates input, fetches BOI, returns the rate as JSON. |
| `src/lib/fx.ts` | All business rules: markup, rate picking, conversion. |
| `tests/fx.test.ts` | Tests for `fx.ts`. |

## Rules

- Rate = BOI rate **on the payment date**. No rate that day (weekend, holiday, before ~15:30) → last rate before it, marked on screen.
- **Rate used = BOI rate + markup** (`DEFAULT_MARKUP` in `fx.ts`, 0 by default; editable on the page).
- **Amount = ₪ ÷ rate used**, 2 decimals.

## Deploy to Vercel

Import the repo in Vercel (**Add New → Project**). Framework is detected as Astro. No settings or env vars needed.

## API

`GET /api/boi-rate?currency=USD|EUR&date=YYYY-MM-DD`

```json
{ "currency": "EUR", "requestedDate": "2026-11-20", "rateDate": "2026-11-20",
  "boiRate": 3.6503, "fallback": false, "source": "https://edge.boi.gov.il/..." }
```

Errors: `400` bad input or future date · `404` no rate in the 10 days before · `502` BOI unreachable.
