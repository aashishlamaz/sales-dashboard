import { Box, Heading } from "@chakra-ui/react";

export default function Panel({ title, children, ...rest }) {
  return (
    <Box as="section" bg="white" border="1px solid #e2e8f0" borderRadius="24px" p={{ base: 5, md: 7 }} minW={0} {...rest}>
      {title && <Heading as="h2" fontSize="xl" fontWeight="800" letterSpacing="-0.015em" mb={5}>{title}</Heading>}
      {children}
    </Box>
  );
}
