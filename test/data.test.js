import test from "node:test";
import assert from "node:assert/strict";
import { addDays, checkOrder, findOrders, generateData, nextNumber, parseCsv, summarise, toCsv } from "../src/data.js";

test("reads quoted values, thousands and optional columns", () => {
  const { rows, skipped } = parseCsv('\ufeffDate,Amount,Product\r\n2026-12-01,"1,250.50","Desk, large"\r\nbad,5,x\r\n2026-02-30,5,x\r\n2026-12-02,,x\r\n');
  assert.deepEqual(rows, [{ number: "SO-1001", date: "2026-12-01", customer: "", product: "Desk, large", region: "Not given", units: 1, amount: 1250.5, status: "Paid" }]);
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
  assert.deepEqual(v.now, { sales: 160, orders: 3, average: 160 / 3, unpaid: 0 });
  assert.deepEqual(v.prev, { sales: 100, orders: 2, average: 50, unpaid: 0 });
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

test("cancelled orders are not sales and pending ones are unpaid", () => {
  const base = { date: "2026-12-01", product: "A", region: "R", units: 1 };
  const v = summarise([{ ...base, amount: 10, status: "Paid" }, { ...base, amount: 20, status: "Pending" }, { ...base, amount: 40, status: "Cancelled" }], { days: 7 });
  assert.equal(v.now.sales, 30);
  assert.equal(v.now.unpaid, 20);
  assert.equal(summarise([{ ...base, amount: 40, status: "Cancelled" }], { days: 7 }), null);
  assert.equal(summarise([], { days: 7 }), null);
});

test("a backup can be restored without repeats", () => {
  const orders = generateData(20, "2026-12-25").map((o, i) => ({ ...o, id: i }));
  orders[0].customer = '=Tea "House", LLC';
  const back = parseCsv(toCsv(orders));
  assert.deepEqual(back.rows, orders.map(({ id, sample, ...o }) => o));
  assert.throws(() => parseCsv(toCsv(orders), orders), /already in your database/);
  const partly = parseCsv(toCsv(orders), orders.slice(3));
  assert.equal(partly.rows.length, 3);
  assert.equal(partly.repeated, orders.length - 3);
});

test("numbers new orders and checks them before saving", () => {
  const others = [{ id: 1, number: "SO-1009" }, { id: 2, number: "INV-7" }];
  assert.equal(nextNumber(others), "SO-1010");
  assert.equal(nextNumber([]), "SO-1001");
  const good = { number: "SO-1010", date: "2026-12-25", product: "Desk", units: 1, amount: 0 };
  assert.equal(checkOrder(good, others), "");
  assert.match(checkOrder({ ...good, number: "so-1009" }, others), /already exists/);
  assert.equal(checkOrder({ ...good, id: 1, number: "SO-1009" }, others), "");
  for (const bad of [{ number: "" }, { date: "" }, { product: "" }, { units: 0 }, { units: 1.5 }, { amount: NaN }, { amount: -1 }]) assert.notEqual(checkOrder({ ...good, ...bad }, others), "");
});

test("searches and sorts orders", () => {
  const o = (id, number, customer, amount, status = "Paid") => ({ id, number, customer, amount, status, product: "Desk", region: "Dubai", date: "2026-12-0" + id });
  const list = [o(1, "SO-9", "Tea House", 50), o(2, "SO-10", "Tea Garden", 5, "Pending"), o(3, "SO-11", "Clinic", 20)];
  const ids = (x) => findOrders(list, x).map((r) => r.id);
  assert.deepEqual(ids({}), [3, 2, 1]);
  assert.deepEqual(ids({ query: "tea dubai" }), [2, 1]);
  assert.deepEqual(ids({ status: "Pending" }), [2]);
  assert.deepEqual(ids({ sort: "amount", down: false }), [2, 3, 1]);
  assert.deepEqual(ids({ sort: "number", down: false }), [1, 2, 3]);
});
