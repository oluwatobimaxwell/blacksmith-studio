import { Box } from '@chakra-ui/react'

/** A task status's dot, in that status's colour. */
export function StatusDot({ color }: { color: string }) {
  return <Box w="8px" h="8px" borderRadius="full" bg={color} flexShrink={0} aria-hidden />
}
