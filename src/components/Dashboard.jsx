import { useMemo, useState } from "react";
import { Box, Button, ButtonGroup, Flex, FormControl, FormLabel, SimpleGrid, Select, Text } from "@chakra-ui/react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { summarise } from "../data";
import { aed, day, whole } from "../format";
import { BRAND, MUTED } from "../theme";
import Panel from "./Panel";

const PERIODS = [7, 30, 90];
const short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const unique = (rows, key) => [...new Set(rows.map((r) => r[key]))].sort();

function Stat({ label, value, now, prev, days, note }) {
  let change = note || "No earlier period to compare";
  if (prev > 0) {
    const pct = Math.round(((now - prev) / prev) * 100);
    change = pct === 0 ? `Same as the ${days} days before` : `${pct > 0 ? "▲ Up" : "▼ Down"} ${Math.abs(pct)}% on the ${days} days before`;
  }
  return (
    <Panel>
      <Text color={MUTED}>{label}</Text>
      <Text fontFamily="heading" fontSize="3xl" fontWeight="800" letterSpacing="-0.03em" lineHeight="1.25">{value}</Text>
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

export default function Dashboard({ orders }) {
  const [days, setDays] = useState(30);
  const [product, setProduct] = useState("");
  const [region, setRegion] = useState("");
  const view = useMemo(() => summarise(orders, { days, product, region }), [orders, days, product, region]);
  if (!view) return <Panel title="No sales yet"><Text color={MUTED}>Add an order in the Orders tab and your charts will appear here.</Text></Panel>;
  const empty = view.now.orders === 0;

  return (
    <Flex direction="column" gap={5}>
      <Flex gap={5} wrap="wrap" align="flex-end">
        <Box role="group" aria-label="Period" w={{ base: "100%", md: "auto" }}>
          <Text fontWeight="500" mb={2}>Period</Text>
          <ButtonGroup isAttached w="100%">
            {PERIODS.map((d) => (
              <Button key={d} size="lg" fontSize="1rem" flex={1} px={6} bg={d === days ? "brand.500" : "white"} color={d === days ? "white" : "#0a0f1c"}
                _hover={{ bg: d === days ? "brand.600" : "#eef3fe" }} border="1px solid #94a3b8" aria-pressed={d === days}
                onClick={() => setDays(d)}>{d} days</Button>
            ))}
          </ButtonGroup>
        </Box>
        {[["Product", "product", product, setProduct], ["Region", "region", region, setRegion]].map(([label, key, value, set]) => (
          <FormControl key={key} flex="1 1 200px" maxW={{ md: "280px" }}>
            <FormLabel>{label}</FormLabel>
            <Select size="lg" fontSize="1rem" bg="white" borderColor="#94a3b8" value={value} onChange={(e) => set(e.target.value)}>
              <option value="">All {label.toLowerCase()}s</option>
              {unique(orders, key).map((x) => <option key={x}>{x}</option>)}
            </Select>
          </FormControl>
        ))}
      </Flex>

      <Text color={MUTED} aria-live="polite">
        {day(view.start, true)} to {day(view.end, true)}{empty && ". No orders match these choices."}
      </Text>

      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={5}>
        <Stat label="Total sales" value={aed(view.now.sales)} now={view.now.sales} prev={view.prev?.sales} days={days} />
        <Stat label="Orders" value={whole.format(view.now.orders)} now={view.now.orders} prev={view.prev?.orders} days={days} />
        <Stat label="Average order" value={aed(view.now.average)} now={view.now.average} prev={view.prev?.average} days={days} />
        <Stat label="Waiting for payment" value={aed(view.now.unpaid)} note="Included in total sales" />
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
        </>
      )}
      <Text color={MUTED}>Cancelled orders are not counted as sales.</Text>
    </Flex>
  );
}
