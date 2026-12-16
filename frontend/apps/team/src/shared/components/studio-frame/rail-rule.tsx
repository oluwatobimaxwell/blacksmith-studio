import { Box } from '@chakra-ui/react'

/** The short rule between the rail's groups of pages, across it. */
export function RailRule() {
  return <Box aria-hidden flexShrink={0} w="20px" h="1px" my="xs" bg="border.subtle" />
}
