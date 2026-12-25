const DAY = 86400000;
const toTime = (iso) => Date.parse(iso + "T00:00:00Z");
export const addDays = (iso, n) => new Date(toTime(iso) + n * DAY).toISOString().slice(0, 10);

const PRODUCTS = { "Office chair": 420, "Standing desk": 1350, "Desk lamp": 140, Monitor: 780, "Filing cabinet": 560 };
const REGIONS = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"];
const CUSTOMERS = ["Example Trading", "Sample Interiors", "Demo Clinic", "Test Kitchen Cafe", "Example Law Office", "Sample Print Shop", "Demo Travel Desk", "Example School", "Sample Fitness Studio", "Demo Property Office"];
export const STATUSES = ["Paid", "Pending", "Cancelled"];

// Sample orders for the demo. The same seed always gives the same figures.
export function generateData(days, end = new Date().toISOString().slice(0, 10)) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const names = Object.keys(PRODUCTS);
  const rows = [];
  for (let i = days - 1; i >= 0; i--) {
    const orders = 2 + Math.floor(random() * 5 + ((days - i) / days) * 2);
    for (let j = 0; j < orders; j++) {
      const product = names[Math.floor(random() ** 1.3 * names.length)];
      const units = 1 + Math.floor(random() * 4);
      const customer = CUSTOMERS[Math.floor(random() * CUSTOMERS.length)];
      const chance = random();
      rows.push({
        number: `SO-${1001 + rows.length}`,
        date: addDays(end, -i),
        customer,
        product,
        region: REGIONS[Math.floor(random() ** 1.6 * REGIONS.length)],
        units,
        amount: units * PRODUCTS[product],
        status: chance < 0.04 ? "Cancelled" : i < 21 && chance > 0.55 ? "Pending" : "Paid",
        sample: true,
      });
    }
  }
  return rows;
}

function splitCsv(text) {
  const rows = [[]];
  let cell = "", quoted = false;
  const endCell = () => { rows[rows.length - 1].push(cell.trim()); cell = ""; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") endCell();
    else if (c === "\n") { endCell(); rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  endCell();
  return rows.filter((r) => r.some(Boolean));
}

const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toTime(s)) && addDays(s, 0) === s;

const digits = (number) => Number(/(\d+)$/.exec(number)?.[1] || 0);
// The next free order number, following the highest one in use.
export function nextNumber(orders) {
  return `SO-${orders.reduce((max, o) => Math.max(max, digits(o.number)), 1000) + 1}`;
}

// Returns a message for the first problem with an order, or "" when it can be saved.
export function checkOrder(o, others) {
  if (!o.number) return "Add an order number.";
  if (others.some((x) => x.id !== o.id && x.number.toLowerCase() === o.number.toLowerCase())) return `Order ${o.number} already exists.`;
  if (!validDate(o.date)) return "Choose a date.";
  if (!o.product) return "Add a product.";
  if (!(Number.isInteger(o.units) && o.units > 0)) return "Units must be a whole number, 1 or more.";
  if (!(Number.isFinite(o.amount) && o.amount >= 0)) return "Amount must be 0 or more.";
  return "";
}

const COLUMNS = ["number", "date", "customer", "product", "region", "units", "amount", "status"];
export function toCsv(orders) {
  // A leading apostrophe stops a spreadsheet from running text as a formula.
  const cell = (v) => `"${String(typeof v === "string" ? v.replace(/^[=+\-@]/, "'$&") : v).replace(/"/g, '""')}"`;
  return "\ufeff" + [COLUMNS, ...orders.map((o) => COLUMNS.map((c) => o[c]))].map((row) => row.map(cell).join(",")).join("\r\n");
}

// Reads a CSV with date and amount columns; the others are optional.
// Orders whose number is already in the database are left out.
export function parseCsv(text, existing = []) {
  const [head = [], ...body] = splitCsv(text.replace(/^\ufeff/, ""));
  const col = Object.fromEntries(head.map((h, i) => [h.toLowerCase(), i]));
  if (col.date === undefined || col.amount === undefined) {
    throw new Error('The file needs columns named "date" and "amount" in its first row.');
  }
  const text_ = (r, name) => (r[col[name]] || "").replace(/^'(?=[=+\-@])/, "");
  const used = new Set(existing.map((o) => o.number.toLowerCase()));
  const rows = [];
  let skipped = 0, repeated = 0;
  for (const r of body) {
    const date = r[col.date] || "", raw = (r[col.amount] || "").replace(/,/g, ""), amount = Number(raw);
    if (!validDate(date) || raw === "" || !(Number.isFinite(amount) && amount >= 0)) { skipped++; continue; }
    const number = text_(r, "number");
    if (number && used.has(number.toLowerCase())) { repeated++; continue; }
    if (number) used.add(number.toLowerCase());
    const units = Number(r[col.units]), status = STATUSES.find((s) => s.toLowerCase() === text_(r, "status").toLowerCase());
    rows.push({
      number, date, customer: text_(r, "customer"), product: text_(r, "product") || "Not given", region: text_(r, "region") || "Not given",
      units: Number.isInteger(units) && units > 0 ? units : 1, amount, status: status || "Paid",
    });
  }
  if (!rows.length && repeated) throw new Error("Every order in this file is already in your database.");
  if (!rows.length) throw new Error("No usable rows found. Dates need to look like 2026-12-25 and amounts must be numbers.");
  let next = Math.max(1000, ...[...existing, ...rows].map((o) => digits(o.number)));
  rows.forEach((o) => { if (!o.number) o.number = `SO-${++next}`; });
  return { rows, skipped, repeated };
}

// Search and sort for the order list.
export function findOrders(orders, { query = "", status = "", sort = "date", down = true }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return orders
    .filter((o) => (!status || o.status === status) && words.every((w) => [o.number, o.customer, o.product, o.region].join(" ").toLowerCase().includes(w)))
    .sort((a, b) => {
      const by = typeof a[sort] === "number" ? a[sort] - b[sort] : String(a[sort]).localeCompare(String(b[sort]), "en", { numeric: true });
      return (by || a.id - b.id) * (down ? -1 : 1);
    });
}

const total = (rows) => rows.reduce((sum, r) => sum + r.amount, 0);

function groupBy(rows, key, limit = 8) {
  const sums = new Map();
  rows.forEach((r) => sums.set(r[key], (sums.get(r[key]) || 0) + r.amount));
  const list = [...sums].map(([name, sales]) => ({ name, sales })).sort((a, b) => b.sales - a.sales);
  if (list.length <= limit) return list;
  const rest = list.slice(limit - 1);
  return [...list.slice(0, limit - 1), { name: `Other (${rest.length})`, sales: rest.reduce((s, x) => s + x.sales, 0) }];
}

// Everything the dashboard shows for one choice of period, product and region. Cancelled orders are not sales.
export function summarise(orders, { days, product = "", region = "" }) {
  const all = orders.filter((o) => o.status !== "Cancelled");
  if (!all.length) return null;
  const dates = all.map((r) => r.date).sort();
  const end = dates[dates.length - 1], first = dates[0];
  const start = addDays(end, 1 - days), before = addDays(start, -days);
  const match = all.filter((r) => (!product || r.product === product) && (!region || r.region === region));
  const now = match.filter((r) => r.date >= start);
  const prev = match.filter((r) => r.date >= before && r.date < start);
  const stats = (rows) => ({ sales: total(rows), orders: rows.length, average: rows.length ? total(rows) / rows.length : 0, unpaid: total(rows.filter((r) => r.status === "Pending")) });
  const byDay = new Map();
  now.forEach((r) => byDay.set(r.date, (byDay.get(r.date) || 0) + r.amount));
  return {
    start, end,
    now: stats(now),
    prev: first <= before ? stats(prev) : null, // only compare when the earlier period is fully covered
    daily: Array.from({ length: days }, (_, i) => ({ date: addDays(start, i), sales: byDay.get(addDays(start, i)) || 0 })),
    products: groupBy(now, "product"),
    regions: groupBy(now, "region"),
  };
}
