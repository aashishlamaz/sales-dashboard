# Sales Dashboard

Record orders and see sales by day, product and region. Orders are kept in a database inside the browser (IndexedDB), so nothing is uploaded and no account is needed.

Live demo: https://aashishlamaz.github.io/portfolio/sales-dashboard/

## What you can do

- Add, edit, delete, search and sort orders
- Track paid, pending and cancelled orders
- Import a CSV file, and download all orders as a backup

A CSV file needs `date` (like `2026-12-25`) and `amount` in its first row. The columns `number`, `customer`, `product`, `region`, `units` and `status` are optional.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the calculations and `npm run build` creates the site in `dist`.

Built with React, Vite, Chakra UI and Recharts.
