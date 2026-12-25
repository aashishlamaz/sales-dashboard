const DAY = 86400000;
const toTime = (iso) => Date.parse(iso + "T00:00:00Z");
export const addDays = (iso, n) => new Date(toTime(iso) + n * DAY).toISOString().slice(0, 10);

const PRODUCTS = { "Office chair": 420, "Standing desk": 1350, "Desk lamp": 140, Monitor: 780, "Filing cabinet": 560 };
const REGIONS = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"];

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
      rows.push({
        date: addDays(end, -i),
        product,
        region: REGIONS[Math.floor(random() ** 1.6 * REGIONS.length)],
        units,
        amount: units * PRODUCTS[product],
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

// Reads a CSV with date and amount columns; product, region and units are optional.
export function parseCsv(text) {
  const [head = [], ...body] = splitCsv(text.replace(/^\ufeff/, ""));
  const col = Object.fromEntries(head.map((h, i) => [h.toLowerCase(), i]));
  if (col.date === undefined || col.amount === undefined) {
    throw new Error('The file needs columns named "date" and "amount" in its first row.');
  }
  const rows = [];
  let skipped = 0;
  for (const r of body) {
    const date = r[col.date], raw = (r[col.amount] || "").replace(/,/g, ""), amount = Number(raw);
    if (!validDate(date || "") || raw === "" || !Number.isFinite(amount)) { skipped++; continue; }
    rows.push({
      date, amount,
      product: r[col.product] || "Not given",
      region: r[col.region] || "Not given",
      units: Number(r[col.units]) || 1,
    });
  }
  if (!rows.length) throw new Error("No usable rows found. Dates need to look like 2026-12-25 and amounts must be numbers.");
  return { rows, skipped };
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

// Everything the dashboard shows for one choice of period, product and region.
export function summarise(all, { days, product = "", region = "" }) {
  const dates = all.map((r) => r.date).sort();
  const end = dates[dates.length - 1], first = dates[0];
  const start = addDays(end, 1 - days), before = addDays(start, -days);
  const match = all.filter((r) => (!product || r.product === product) && (!region || r.region === region));
  const now = match.filter((r) => r.date >= start);
  const prev = match.filter((r) => r.date >= before && r.date < start);
  const stats = (rows) => ({ sales: total(rows), orders: rows.length, average: rows.length ? total(rows) / rows.length : 0 });
  const byDay = new Map();
  now.forEach((r) => byDay.set(r.date, (byDay.get(r.date) || 0) + r.amount));
  return {
    start, end,
    now: stats(now),
    prev: first <= before ? stats(prev) : null, // only compare when the earlier period is fully covered
    daily: Array.from({ length: days }, (_, i) => ({ date: addDays(start, i), sales: byDay.get(addDays(start, i)) || 0 })),
    products: groupBy(now, "product"),
    regions: groupBy(now, "region"),
    rows: [...now].sort((a, b) => b.date.localeCompare(a.date)),
  };
}
