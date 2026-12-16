import { keyframes } from '@emotion/react'
import { Box } from '@chakra-ui/react'
import type { RailMark as Mark } from './utils'

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`

/** A dot at the corner of a rail icon: pulsing while something works there, steady for something new. */
export function RailMark({ kind }: { kind: Mark }) {
  return (
    <Box
      aria-hidden
      position="absolute"
      top="6px"
      right="6px"
      w="8px"
      h="8px"
      borderRadius="full"
      bg="accent"
      boxShadow="0 0 0 2px var(--chakra-colors-surface-canvas)"
      animation={kind === 'working' ? `${pulse} 1.6s ease-in-out infinite` : undefined}
      pointerEvents="none"
    />
  )
}
