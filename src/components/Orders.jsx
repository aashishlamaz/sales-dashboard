import { useMemo, useRef, useState } from "react";
import {
  Box, Button, Flex, FormControl, FormLabel, Input, Select, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr,
} from "@chakra-ui/react";
import { STATUSES, findOrders, nextNumber, toCsv } from "../data";
import { day, money, whole } from "../format";
import { MUTED } from "../theme";
import OrderForm from "./OrderForm";
import Panel from "./Panel";

const PAGE = 15;
const COLUMNS = [["number", "Order"], ["date", "Date"], ["customer", "Customer"], ["product", "Product"], ["region", "Region"], ["units", "Units", true], ["amount", "AED", true], ["status", "Payment"]];
const TONE = { Paid: ["#dcfce7", "#14532d"], Pending: ["#fef3c7", "#713f12"], Cancelled: ["#e2e8f0", "#334155"] };
const pill = { size: "lg", fontSize: "1rem", borderRadius: "full" };
const field = { size: "lg", fontSize: "1rem", borderColor: "#94a3b8" };

const Status = ({ value }) => (
  <Text as="span" bg={TONE[value][0]} color={TONE[value][1]} borderRadius="full" px={3} py={1} fontWeight="600" fontSize="0.95rem">{value}</Text>
);

export default function Orders({ orders, onSave, onDelete, onImport }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState({ sort: "date", down: true });
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(null);
  const picker = useRef(null);
  const found = useMemo(() => findOrders(orders, { query, status, ...sort }), [orders, query, status, sort]);
  const pages = Math.max(1, Math.ceil(found.length / PAGE)), at = Math.min(page, pages - 1);
  const list = found.slice(at * PAGE, (at + 1) * PAGE);

  const today = new Date();
  const blank = () => ({
    number: nextNumber(orders), customer: "", product: "", region: "", units: 1, amount: "", status: "Paid",
    date: new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  });
  const remove = (o) => window.confirm(`Delete order ${o.number}? This can't be undone.`) && onDelete(o.id);

  function backup() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCsv(findOrders(orders, { sort: "number", down: false }))], { type: "text/csv" }));
    a.download = "sales-orders.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const actions = (o) => (
    <Flex gap={2} justify="flex-end">
      <Button variant="outline" borderRadius="full" aria-label={`Edit ${o.number}`} onClick={() => setEditing(o)}>Edit</Button>
      <Button variant="ghost" borderRadius="full" aria-label={`Delete ${o.number}`} onClick={() => remove(o)}>Delete</Button>
    </Flex>
  );

  return (
    <Panel>
      <Flex gap={3} wrap="wrap" mb={6}>
        <Button {...pill} colorScheme="brand" flex={{ base: "1 1 100%", md: "none" }} onClick={() => setEditing(blank())}>Add an order</Button>
        <input ref={picker} type="file" accept=".csv,text/csv" hidden aria-label="Orders CSV file"
          onChange={(e) => { const file = e.target.files[0]; e.target.value = ""; if (file) onImport(file); }} />
        <Button {...pill} variant="outline" flex={{ base: "1 1 100%", md: "none" }} onClick={() => picker.current.click()}>Import a CSV file</Button>
        <Button {...pill} variant="outline" flex={{ base: "1 1 100%", md: "none" }} isDisabled={!orders.length} onClick={backup}>Download all orders</Button>
      </Flex>

      <Flex gap={4} wrap="wrap" mb={5}>
        <FormControl flex="2 1 260px">
          <FormLabel>Search</FormLabel>
          <Input {...field} type="search" placeholder="Order, customer, product or region" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        </FormControl>
        <FormControl flex="1 1 160px">
          <FormLabel>Payment</FormLabel>
          <Select {...field} value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </FormControl>
      </Flex>

      <Text color={MUTED} mb={3} aria-live="polite">{whole.format(found.length)} {found.length === 1 ? "order" : "orders"}{found.length !== orders.length && ` of ${whole.format(orders.length)}`}</Text>

      <TableContainer display={{ base: "none", lg: "block" }}>
        <Table sx={{ "th, td": { fontSize: "1rem", px: 2.5, whiteSpace: "normal" }, th: { textTransform: "none", letterSpacing: 0 } }}>
          <Thead>
            <Tr>
              {COLUMNS.map(([key, label, numeric]) => (
                <Th key={key} isNumeric={numeric} aria-sort={sort.sort === key ? (sort.down ? "descending" : "ascending") : undefined}>
                  <Button variant="link" color={MUTED} fontSize="1rem" fontWeight="600" onClick={() => { setSort({ sort: key, down: sort.sort === key ? !sort.down : false }); setPage(0); }}>
                    {label}{sort.sort === key && (sort.down ? " ↓" : " ↑")}
                  </Button>
                </Th>
              ))}
              <Th><Box as="span" srOnly>Actions</Box></Th>
            </Tr>
          </Thead>
          <Tbody>
            {list.map((o) => (
              <Tr key={o.id}>
                <Td fontWeight="600">{o.number}</Td><Td whiteSpace="nowrap!important">{day(o.date, true)}</Td><Td>{o.customer || "–"}</Td><Td>{o.product}</Td><Td>{o.region}</Td>
                <Td isNumeric>{o.units}</Td><Td isNumeric>{money.format(o.amount)}</Td><Td><Status value={o.status} /></Td><Td>{actions(o)}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>

      <Box as="ul" listStyleType="none" display={{ base: "block", lg: "none" }}>
        {list.map((o) => (
          <Box as="li" key={o.id} py={4} borderTop="1px solid #e2e8f0">
            <Flex justify="space-between" gap={3}><Text fontWeight="700">{o.number}</Text><Text fontWeight="700" whiteSpace="nowrap">AED {money.format(o.amount)}</Text></Flex>
            <Text>{o.customer ? `${o.customer}, ` : ""}{o.units} × {o.product}</Text>
            <Text color={MUTED} mb={3}>{day(o.date, true)}, {o.region}</Text>
            <Flex justify="space-between" align="center" wrap="wrap" gap={2}><Status value={o.status} />{actions(o)}</Flex>
          </Box>
        ))}
      </Box>

      {pages > 1 && (
        <Flex align="center" justify="space-between" gap={3} mt={5}>
          <Button {...pill} variant="outline" isDisabled={at === 0} onClick={() => setPage(at - 1)}>Previous</Button>
          <Text color={MUTED}>Page {at + 1} of {pages}</Text>
          <Button {...pill} variant="outline" isDisabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</Button>
        </Flex>
      )}
      {editing && <OrderForm order={editing} orders={orders} onClose={() => setEditing(null)} onSave={async (o) => { const ok = await onSave(o); if (ok) setEditing(null); return ok; }} />}
    </Panel>
  );
}
