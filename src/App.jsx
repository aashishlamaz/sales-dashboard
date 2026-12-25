import { useEffect, useState } from "react";
import {
  Alert, AlertIcon, Box, Button, Container, Flex, Heading, Link, Tab, TabList, TabPanel, TabPanels, Tabs, Text,
} from "@chakra-ui/react";
import Dashboard from "./components/Dashboard";
import Orders from "./components/Orders";
import Panel from "./components/Panel";
import { generateData, parseCsv } from "./data";
import * as db from "./db";
import { whole } from "./format";
import { MUTED } from "./theme";

const count = (n, name) => `${whole.format(n)} ${name}${n === 1 ? "" : "s"}`;

function App() {
  const [orders, setOrders] = useState(null);
  const [offline, setOffline] = useState(false); // true when this browser blocks its database
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    db.loadOrders().then(setOrders).catch(() => {
      setOffline(true);
      setOrders(generateData(180).map((o, id) => ({ ...o, id: id + 1 })));
    });
  }, []);

  // Saves first, then shows what the database really holds.
  async function change(work) {
    try {
      await work();
      setOrders(await db.allOrders());
      return true;
    } catch {
      setNotice({ status: "error", text: "This browser could not save the change." });
      return false;
    }
  }

  const samples = orders?.filter((o) => o.sample) || [];
  const save = (order) => { setNotice(null); navigator.storage?.persist?.(); return change(() => db.saveOrder(order)); };
  const remove = (id) => { setNotice(null); change(() => db.deleteOrder(id)); };
  const clearSamples = () => { setNotice(null); change(() => db.deleteOrders(samples.map((o) => o.id))); };

  async function importFile(file) {
    try {
      const own = orders.filter((o) => !o.sample);
      const { rows, skipped, repeated } = parseCsv(await file.text(), own);
      const ok = await change(async () => { await db.addOrders(rows); await db.deleteOrders(samples.map((o) => o.id)); });
      if (!ok) return;
      setNotice({
        status: "success",
        text: [`${count(rows.length, "order")} added.`, repeated && `${count(repeated, "order")} already in your database.`,
          skipped && `${count(skipped, "row")} skipped because the date or amount could not be read.`].filter(Boolean).join(" "),
      });
    } catch (e) {
      setNotice({ status: "error", text: e.message });
    }
  }

  const tab = { fontSize: "1.05rem", fontWeight: 600, borderRadius: "full", px: 7, py: 3, color: "#0a0f1c", _selected: { bg: "brand.500", color: "white" } };

  return (
    <>
      <Box as="header" bg="#090d18" color="white" pt={{ base: 10, md: 14 }} pb={{ base: 28, md: 32 }}>
        <Container maxW="1240px" px={5}>
          <Heading as="h1" fontSize={{ base: "4xl", md: "6xl" }} fontWeight="800" letterSpacing="-0.035em" lineHeight="1">
            Sales Dashboard
          </Heading>
          <Text mt={4} fontSize="lg" color="#bcc6d8" maxW="38rem">
            Record your orders and see what sells, where and when.
          </Text>
        </Container>
      </Box>
      <Container as="main" maxW="1240px" px={5} mt={-20} pb={12}>
        {orders && (
          <Tabs variant="unstyled">
            <Panel mb={5}>
              <Flex gap={4} wrap="wrap" align="center" justify="space-between">
                <Box flex="1 1 320px">
                  <Text fontWeight="700" fontSize="lg">{count(orders.length, "order")} in your database</Text>
                  <Text color={MUTED}>
                    {samples.length > 0 && `${samples.length === orders.length ? "These are" : `${whole.format(samples.length)} are`} made-up samples. `}
                    {offline ? "This browser is blocking storage, so changes can't be saved." : "Orders are saved in this browser on this device, and nowhere else."}
                  </Text>
                </Box>
                {samples.length > 0 && !offline && <Button size="lg" fontSize="1rem" borderRadius="full" variant="outline" w={{ base: "100%", md: "auto" }} onClick={clearSamples}>Remove sample orders</Button>}
              </Flex>
              {notice && <Alert status={notice.status} mt={5} borderRadius="12px"><AlertIcon />{notice.text}</Alert>}
            </Panel>
            <TabList gap={2} mb={5}><Tab {...tab}>Dashboard</Tab><Tab {...tab}>Orders</Tab></TabList>
            <TabPanels>
              <TabPanel p={0}><Dashboard orders={orders} /></TabPanel>
              <TabPanel p={0}><Orders orders={orders} onSave={save} onDelete={remove} onImport={importFile} /></TabPanel>
            </TabPanels>
          </Tabs>
        )}
      </Container>
      <Container as="footer" maxW="1240px" px={5} pb={10} color={MUTED}>
        Made by <Link href="https://aashishlamaz.github.io/portfolio/" color="brand.600" textDecoration="underline">Aashish Lama</Link>
      </Container>
    </>
  );
}

export default App;
