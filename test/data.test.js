import test from "node:test";
import assert from "node:assert/strict";
import { addDays, generateData, parseCsv, summarise } from "../src/data.js";

test("reads quoted values, thousands and optional columns", () => {
  const { rows, skipped } = parseCsv('\ufeffDate,Amount,Product\r\n2026-12-01,"1,250.50","Desk, large"\r\nbad,5,x\r\n2026-02-30,5,x\r\n2026-12-02,,x\r\n');
  assert.deepEqual(rows, [{ date: "2026-12-01", amount: 1250.5, product: "Desk, large", region: "Not given", units: 1 }]);
  assert.equal(skipped, 3);
});

test("explains a file it cannot use", () => {
  assert.throws(() => parseCsv("a,b\n1,2"), /date.*amount/);
  assert.throws(() => parseCsv("date,amount\nx,y"), /No usable rows/);
  assert.throws(() => parseCsv(""), /date.*amount/);
});

test("totals, filters and compares with the period before", () => {
  const row = (date, amount, product = "A", region = "R") => ({ date, amount, product, region, units: 1 });
  const rows = [row("2026-12-14", 100), row("2026-12-13", 50, "B"), row("2026-12-08", 10), row("2026-12-07", 40), row("2026-12-01", 60)];
  const v = summarise(rows, { days: 7 });
  assert.equal(v.start, "2026-12-08");
  assert.deepEqual(v.now, { sales: 160, orders: 3, average: 160 / 3 });
  assert.deepEqual(v.prev, { sales: 100, orders: 2, average: 50 });
  assert.equal(v.daily.length, 7);
  assert.equal(v.daily.reduce((s, d) => s + d.sales, 0), 160);
  assert.deepEqual(v.products, [{ name: "A", sales: 110 }, { name: "B", sales: 50 }]);
  assert.equal(summarise(rows, { days: 7, product: "B" }).now.sales, 50);
  assert.equal(summarise(rows, { days: 30 }).prev, null);
});

test("groups the smallest products as Other without losing sales", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ date: "2026-12-01", amount: i + 1, product: "P" + i, region: "R", units: 1 }));
  const { products } = summarise(rows, { days: 7 });
  assert.equal(products.length, 8);
  assert.equal(products.reduce((s, p) => s + p.sales, 0), 78);
});

test("sample data is repeatable and covers every day", () => {
  const a = generateData(180, "2026-12-25");
  assert.deepEqual(a, generateData(180, "2026-12-25"));
  assert.equal(new Set(a.map((r) => r.date)).size, 180);
  assert.equal(a[0].date, addDays("2026-12-25", -179));
});
