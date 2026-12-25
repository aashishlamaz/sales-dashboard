import { useState } from "react";
import {
  Alert, AlertIcon, Button, FormControl, FormLabel, Input, Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter,
  ModalHeader, ModalOverlay, Select, SimpleGrid,
} from "@chakra-ui/react";
import { STATUSES, checkOrder } from "../data";

const FIELDS = [
  ["number", "Order number"], ["date", "Date", { type: "date" }],
  ["customer", "Customer"], ["product", "Product", { list: "products" }],
  ["region", "Region", { list: "regions" }], ["units", "Units", { type: "number", min: 1, step: 1 }],
  ["amount", "Total amount (AED)", { type: "number", min: 0, step: "any" }],
];

export default function OrderForm({ order, orders, onSave, onClose }) {
  const [form, setForm] = useState(order);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const names = (key) => [...new Set(orders.map((o) => o[key]))].sort();
  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = { ...form, units: Number(form.units), amount: form.amount === "" ? NaN : Number(form.amount) };
    for (const key of ["number", "customer", "product", "region"]) next[key] = next[key].trim();
    next.region ||= "Not given";
    delete next.sample; // an edited sample order becomes your own
    const problem = checkOrder(next, orders);
    if (problem) return setError(problem);
    setSaving(true);
    if (!(await onSave(next))) { setSaving(false); setError("The order could not be saved in this browser."); }
  }

  return (
    <Modal isOpen onClose={onClose} size="2xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent as="form" onSubmit={submit} noValidate borderRadius="24px" mx={4}>
        <ModalHeader fontFamily="heading" fontWeight="800" fontSize="2xl">{order.id ? `Edit ${order.number}` : "New order"}</ModalHeader>
        <ModalCloseButton size="lg" />
        <ModalBody>
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
            {FIELDS.map(([key, label, props]) => (
              <FormControl key={key}>
                <FormLabel>{label}</FormLabel>
                <Input size="lg" fontSize="1rem" borderColor="#94a3b8" value={form[key]} onChange={change(key)} maxLength={80} {...props} />
              </FormControl>
            ))}
            <FormControl>
              <FormLabel>Payment</FormLabel>
              <Select size="lg" fontSize="1rem" borderColor="#94a3b8" value={form.status} onChange={change("status")}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </FormControl>
          </SimpleGrid>
          <datalist id="products">{names("product").map((x) => <option key={x} value={x} />)}</datalist>
          <datalist id="regions">{names("region").map((x) => <option key={x} value={x} />)}</datalist>
          {error && <Alert status="error" mt={5} borderRadius="12px"><AlertIcon />{error}</Alert>}
        </ModalBody>
        <ModalFooter gap={3}>
          <Button size="lg" fontSize="1rem" borderRadius="full" variant="outline" onClick={onClose}>Cancel</Button>
          <Button size="lg" fontSize="1rem" borderRadius="full" colorScheme="brand" type="submit" isLoading={saving}>Save order</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
