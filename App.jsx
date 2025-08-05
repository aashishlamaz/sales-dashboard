
import { Box, Container } from "@chakra-ui/react";
import Dashboard from "./components/Dashboard";

function App() {
  return (
    <Container maxW="container.xl" py={10}>
      <Box textAlign="center" mb={6} fontSize="2xl" fontWeight="bold">
        Sales Dashboard
      </Box>
      <Dashboard />
    </Container>
  );
}

export default App;
