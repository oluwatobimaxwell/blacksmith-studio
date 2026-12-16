import { Box } from '@chakra-ui/react'

/** The small dot between two facts on a meta line. */
export function MetaDot() {
  return <Box as="span" w="3px" h="3px" borderRadius="full" bg="border.subtle" flexShrink={0} />
}
