import { extendTheme } from "@chakra-ui/react";

export const BRAND = "#2563eb";
export const MUTED = "#475569";

export default extendTheme({
  fonts: {
    heading: '"Inter Tight", Inter, system-ui, sans-serif',
    body: "Inter, system-ui, sans-serif",
  },
  colors: { brand: { 500: BRAND, 600: "#1d4ed8", 700: "#1e40af" } },
  styles: { global: { html: { fontSize: "17px" }, body: { bg: "#f5f7fb", color: "#0a0f1c" } } },
});
