import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBoiCsv, pickRate, convert, isIsoDate, isCurrency, addDays } from "../src/lib/fx.ts";

const CSV = `SERIES_CODE,FREQ,BASE_CURRENCY,COUNTER_CURRENCY,UNIT_MEASURE,DATA_TYPE,DATA_SOURCE,TIME_COLLECT,CONF_STATUS,PUB_WEBSITE,UNIT_MULT,COMMENTS,TIME_PERIOD,OBS_VALUE,RELEASE_STATUS
RER_EUR_ILS,D,EUR,ILS,ILS,OF00,BOI_MRKT,V,F,Y,0,,2026-11-12,3.5374,YP
RER_EUR_ILS,D,EUR,ILS,ILS,OF00,BOI_MRKT,V,F,Y,0,,2026-11-13,3.5394,YP
RER_EUR_ILS,D,EUR,ILS,ILS,OF00,BOI_MRKT,V,F,Y,0,,2026-11-16,3.5473,YP`;
const rows = parseBoiCsv(CSV);

test("parses BOI CSV by column name", () => assert.equal(rows.length, 3));
test("uses the rate on the date", () => assert.deepEqual(pickRate(rows, "2026-11-16"), { date: "2026-11-16", rate: 3.5473 }));
test("weekend falls back to last rate before", () => assert.equal(pickRate(rows, "2026-11-14")?.date, "2026-11-13"));
test("no rate in range returns null", () => assert.equal(pickRate(rows, "2026-11-01"), null));
test("no markup by default", () => assert.equal(convert(1000, 3.37).rateUsed, 3.37));
test("markup 0.10: 3.37 -> 3.47", () => assert.equal(convert(1000, 3.37, 0.1).rateUsed, 3.47));
test("₪10,000 at 3.6503 = €2,739.50", () => assert.equal(convert(10000, 3.6503).foreign.toFixed(2), "2739.50"));
test("rejects bad input", () => {
  assert.equal(isIsoDate("2026-13-40"), false);
  assert.equal(isCurrency("GBP"), false);
  assert.equal(addDays("2026-11-20", -10), "2026-11-10");
});
