# CLAUDE.md — Shekel FX Calculator

See README.md for setup and architecture.

## Context

- Data source: Bank of Israel SDMX API, series `RER_USD_ILS` / `RER_EUR_ILS`, CSV format, no API key.
  `https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/EXR/1.0/RER_EUR_ILS?startperiod=2026-11-10&endperiod=2026-11-20&format=csv`
- The BOI API sends no CORS headers. All BOI calls go through `src/pages/api/boi-rate.ts`. Never fetch BOI from client code.
- Do not use `boi.org.il/PublicApi/GetExchangeRates`: it returns only today's rates.

## Rules

- All business logic lives in `src/lib/fx.ts` as pure functions. The API route and page import from it. Don't duplicate logic.
- Any change to `fx.ts` needs a matching test in `tests/fx.test.ts`. Run `npm test` and `npm run build` before finishing.
- The site stays `output: "static"`. Only the API route has `prerender = false`.
- Parse BOI CSV by column name (`TIME_PERIOD`, `OBS_VALUE`), never by position.
- Dates are `YYYY-MM-DD`; "today" is Israel time (`todayInIsrael()`).

## Ideas not built yet

- Reverse direction (foreign → ₪).
- More currencies: extend `CURRENCIES` in `fx.ts`.
- Hebrew / RTL UI.
