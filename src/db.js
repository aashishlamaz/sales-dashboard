// The order database. It lives in the visitor's own browser (IndexedDB), so nothing is sent anywhere.
import { generateData } from "./data";

let opening;
const open = () => (opening ||= new Promise((resolve, reject) => {
  const req = indexedDB.open("sales-dashboard", 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore("orders", { keyPath: "id", autoIncrement: true }).createIndex("date", "date");
    req.result.createObjectStore("meta", { keyPath: "key" });
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
}));

// Runs one all-or-nothing transaction and resolves once it is safely stored.
async function run(work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["orders", "meta"], "readwrite");
    const out = work(tx.objectStore("orders"), tx.objectStore("meta"));
    tx.oncomplete = () => resolve(out?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const allOrders = () => run((orders) => orders.getAll());
export const saveOrder = (order) => run((orders) => orders.put(order));
export const deleteOrder = (id) => run((orders) => orders.delete(id));
export const addOrders = (list) => run((orders) => list.forEach((o) => orders.add(o)));
export const deleteOrders = (ids) => run((orders) => ids.forEach((id) => orders.delete(id)));

// First visit: fill the database with sample orders. They are never added back once removed.
export async function loadOrders() {
  const seeded = await run((_, meta) => meta.get("seeded"));
  if (!seeded) {
    await run((orders, meta) => {
      generateData(180).forEach((o) => orders.add(o));
      meta.put({ key: "seeded" });
    });
  }
  return allOrders();
}
