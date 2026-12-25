import { Box, Container, Heading, Link, Text } from "@chakra-ui/react";
import Dashboard from "./components/Dashboard";

function App() {
  return (
    <>
      <Box as="header" bg="#090d18" color="white" pt={{ base: 10, md: 14 }} pb={{ base: 28, md: 32 }}>
        <Container maxW="1240px" px={5}>
          <Heading as="h1" fontSize={{ base: "4xl", md: "6xl" }} fontWeight="800" letterSpacing="-0.035em" lineHeight="1">
            Sales Dashboard
          </Heading>
          <Text mt={4} fontSize="lg" color="#bcc6d8" maxW="38rem">
            See what sells, where and when. Open your own sales file, or explore the sample data.
          </Text>
        </Container>
      </Box>
      <Container as="main" maxW="1240px" px={5} mt={{ base: -20, md: -20 }} pb={12}>
        <Dashboard />
      </Container>
      <Container as="footer" maxW="1240px" px={5} pb={10} color="#475569">
        Made by <Link href="https://aashishlamaz.github.io/portfolio/" color="brand.600" textDecoration="underline">Aashish Lama</Link>
      </Container>
    </>
  );
}

export default App;
