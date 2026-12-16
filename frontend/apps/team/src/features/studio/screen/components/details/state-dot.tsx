import { Box } from '@chakra-ui/react'
import { LiveDot } from '@blacksmith/ui-kit'

/** A small dot for how something stands: pulsing while it works, else still in `color`. */
export function StateDot({ isLive, color }: { isLive: boolean; color: string }) {
  if (isLive) return <LiveDot intent="working" />
  return <Box boxSize="6px" borderRadius="full" flexShrink={0} bg={color} />
}
