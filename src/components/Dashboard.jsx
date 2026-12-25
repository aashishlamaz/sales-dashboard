import { useMemo, useRef, useState } from "react";
import {
  Alert, AlertIcon, Box, Button, ButtonGroup, Flex, FormControl, FormLabel, Heading, Select, SimpleGrid,
  Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr,
} from "@chakra-ui/react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { generateData, parseCsv, summarise } from "../data";
import { BRAND } from "../theme";

const PERIODS = [7, 30, 90];
const SHOWN = 10;
const MUTED = "#475569";
const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const aed = (n) => `AED ${whole.format(n)}`;
const day = (iso, year) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: year ? "numeric" : undefined, timeZone: "UTC" });
const unique = (rows, key) => [...new Set(rows.map((r) => r[key]))].sort();

function Panel({ title, children, ...rest }) {
  return (
    <Box as="section" bg="white" border="1px solid #e2e8f0" borderRadius="24px" p={{ base: 5, md: 7 }} minW={0} {...rest}>
      {title && <Heading as="h2" fontSize="xl" fontWeight="800" letterSpacing="-0.015em" mb={5}>{title}</Heading>}
      {children}
    </Box>
  );
}

function Stat({ label, value, now, prev, days }) {
  let change = "No earlier period to compare";
  if (prev > 0) {
    const pct = Math.round(((now - prev) / prev) * 100);
    change = pct === 0 ? `Same as the ${days} days before` : `${pct > 0 ? "▲ Up" : "▼ Down"} ${Math.abs(pct)}% on the ${days} days before`;
  }
  return (
    <Panel>
      <Text color={MUTED}>{label}</Text>
      <Text fontFamily="heading" fontSize={{ base: "3xl", md: "4xl" }} fontWeight="800" letterSpacing="-0.03em" lineHeight="1.25">{value}</Text>
      <Text color={MUTED}>{change}</Text>
    </Panel>
  );
}

function Tip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { date, name, sales } = payload[0].payload;
  return (
    <Box bg="#090d18" color="white" borderRadius="12px" px={4} py={2}>
      <Text>{date ? day(date, true) : name}</Text>
      <Text fontWeight="700">{aed(sales)}</Text>
    </Box>
  );
}

function Ranking({ data }) {
  return (
    <Box h={`${data.length * 52 + 8}px`}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 64, top: 0, bottom: 0 }}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis type="category" dataKey="name" width={118} axisLine={false} tickLine={false} tick={{ fontSize: 15, fill: "#0a0f1c" }}
            tickFormatter={(t) => (t.length > 15 ? t.slice(0, 14) + "…" : t)} />
          <Tooltip content={<Tip />} cursor={{ fill: "#eef3fe" }} />
          <Bar dataKey="sales" fill={BRAND} radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
            <LabelList dataKey="sales" position="right" formatter={(v) => short.format(v)} style={{ fontSize: 15, fill: "#0a0f1c" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}

export default function Dashboard() {
  const sample = useMemo(() => generateData(180), []);
  const [rows, setRows] = useState(sample);
  const [source, setSource] = useState(null);
  const [error, setError] = useState("");
  const [days, setDays] = useState(30);
  const [product, setProduct] = useState("");
  const [region, setRegion] = useState("");
  const [all, setAll] = useState(false);
  const picker = useRef(null);
  const view = useMemo(() => summarise(rows, { days, product, region }), [rows, days, product, region]);

  const load = (next, name) => {
    setRows(next); setSource(name); setProduct(""); setRegion(""); setAll(false); setError("");
  };

  async function openFile(e) {
    const file = e.target.files[0];
    e.target.value = ""; // so the same file can be opened again after a fix
    if (!file) return;
    try {
      const { rows: next, skipped } = parseCsv(await file.text());
      load(next, { name: file.name, count: next.length, skipped });
    } catch (err) {
      setError(err.message);
    }
  }

  function downloadSample() {
    const csv = ["date,product,region,units,amount", ...sample.map((r) => [r.date, r.product, r.region, r.units, r.amount].join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "sample-sales.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const empty = view.now.orders === 0;
  const list = all ? view.rows : view.rows.slice(0, SHOWN);
  const wide = { display: { base: "none", md: "table-cell" } }; // columns dropped on phones
  const button = { size: "lg", borderRadius: "full", fontSize: "1rem" };

  return (
    <Flex direction="column" gap={5}>
      <Panel>
        <Flex gap={4} wrap="wrap" align="center" justify="space-between">
          <Box flex="1 1 300px">
            <Text fontWeight="700" fontSize="lg">{source ? source.name : "Sample data"}</Text>
            <Text color={MUTED}>
              {source
                ? `${whole.format(source.count)} ${source.count === 1 ? "order" : "orders"} loaded${source.skipped ? `. ${source.skipped} ${source.skipped === 1 ? "row" : "rows"} skipped because the date or amount could not be read` : ""}.`
                : "These sales are made up. Your own file stays in your browser and is never uploaded."}
            </Text>
          </Box>
          <Flex gap={3} wrap="wrap" w={{ base: "100%", md: "auto" }}>
            <input ref={picker} type="file" accept=".csv,text/csv" onChange={openFile} hidden aria-label="Sales CSV file" />
            <Button {...button} colorScheme="brand" flex={{ base: "1 1 100%", md: "none" }} onClick={() => picker.current.click()}>Open a CSV file</Button>
            {source
              ? <Button {...button} variant="outline" flex={{ base: "1 1 100%", md: "none" }} onClick={() => load(sample, null)}>Use sample data</Button>
              : <Button {...button} variant="outline" flex={{ base: "1 1 100%", md: "none" }} onClick={downloadSample}>Get a sample file</Button>}
          </Flex>
        </Flex>
        {error && <Alert status="error" mt={5} borderRadius="12px"><AlertIcon />{error}</Alert>}
      </Panel>

      <Flex gap={5} wrap="wrap" align="flex-end">
        <Box role="group" aria-label="Period" w={{ base: "100%", md: "auto" }}>
          <Text fontWeight="500" mb={2}>Period</Text>
          <ButtonGroup isAttached w="100%">
            {PERIODS.map((d) => (
              <Button key={d} size="lg" fontSize="1rem" flex={1} px={6} bg={d === days ? "brand.500" : "white"} color={d === days ? "white" : "#0a0f1c"}
                _hover={{ bg: d === days ? "brand.600" : "#eef3fe" }} border="1px solid #94a3b8" aria-pressed={d === days}
                onClick={() => { setDays(d); setAll(false); }}>{d} days</Button>
            ))}
          </ButtonGroup>
        </Box>
        {[["Product", "product", product, setProduct], ["Region", "region", region, setRegion]].map(([label, key, value, set]) => (
          <FormControl key={key} flex="1 1 200px" maxW={{ md: "280px" }}>
            <FormLabel>{label}</FormLabel>
            <Select size="lg" fontSize="1rem" bg="white" borderColor="#94a3b8" value={value} onChange={(e) => { set(e.target.value); setAll(false); }}>
              <option value="">All {label.toLowerCase()}s</option>
              {unique(rows, key).map((x) => <option key={x}>{x}</option>)}
            </Select>
          </FormControl>
        ))}
      </Flex>

      <Text color={MUTED} aria-live="polite">
        {day(view.start, true)} to {day(view.end, true)}{empty && ". No orders match these choices."}
      </Text>

      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
        <Stat label="Total sales" value={aed(view.now.sales)} now={view.now.sales} prev={view.prev?.sales} days={days} />
        <Stat label="Orders" value={whole.format(view.now.orders)} now={view.now.orders} prev={view.prev?.orders} days={days} />
        <Stat label="Average order" value={aed(view.now.average)} now={view.now.average} prev={view.prev?.average} days={days} />
      </SimpleGrid>

      {!empty && (
        <>
          <Panel title="Sales by day (AED)">
            <Box h="320px">
              <ResponsiveContainer>
                <AreaChart data={view.daily} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={(d) => day(d)} minTickGap={36} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} tick={{ fontSize: 15, fill: MUTED }} tickMargin={8} height={34} />
                  <YAxis tickFormatter={(v) => short.format(v)} width={48} tickLine={false} axisLine={false} tick={{ fontSize: 15, fill: MUTED }} />
                  <Tooltip content={<Tip />} cursor={{ stroke: "#94a3b8" }} />
                  <Area dataKey="sales" stroke={BRAND} strokeWidth={2} fill={BRAND} fillOpacity={0.1} activeDot={{ r: 5, stroke: "white", strokeWidth: 2 }} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Panel>

          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={5}>
            <Panel title="Sales by product (AED)"><Ranking data={view.products} /></Panel>
            <Panel title="Sales by region (AED)"><Ranking data={view.regions} /></Panel>
          </SimpleGrid>

          <Panel title="Orders">
            <TableContainer tabIndex={0} role="region" aria-label="Orders">
              <Table sx={{ "th, td": { fontSize: "1rem", px: { base: 2, md: 3 }, whiteSpace: "normal" }, th: { textTransform: "none", letterSpacing: 0, color: MUTED } }}>
                <Thead><Tr><Th>Date</Th><Th>Product</Th><Th {...wide}>Region</Th><Th {...wide} isNumeric>Units</Th><Th isNumeric>AED</Th></Tr></Thead>
                <Tbody>
                  {list.map((r, i) => (
                    <Tr key={i}><Td>{day(r.date)}</Td><Td>{r.product}</Td><Td {...wide}>{r.region}</Td><Td {...wide} isNumeric>{r.units}</Td><Td isNumeric>{whole.format(r.amount)}</Td></Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
            {view.rows.length > SHOWN && (
              <Button {...button} mt={5} variant="outline" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${view.rows.length} orders`}</Button>
            )}
          </Panel>
        </>
      )}
    </Flex>
  );
}
