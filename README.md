# Sales Dashboard

See sales by day, product and region. Open a CSV file or explore the sample data. Files stay in the browser and are never uploaded.

Live demo: https://aashishlamaz.github.io/portfolio/sales-dashboard/

## Your sales file

The first row needs `date` (like `2026-12-25`) and `amount`. The columns `product`, `region` and `units` are optional.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the calculations and `npm run build` creates the site in `dist`.

Built with React, Vite, Chakra UI and Recharts.
