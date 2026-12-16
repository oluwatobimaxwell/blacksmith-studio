import { Box } from '@chakra-ui/react'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { statusGlow } from '../utils/status-glow'

/** A faint light from a block's top-left corner in the colour of how what it heads is; the block sets itself
 *  `position="relative"` and `overflow="hidden"` and its content above. */
export function StatusGlowLayer({ dot }: { dot: LiveDotIntent | null }) {
  return (
    <Box
      position="absolute"
      inset={0}
      bgGradient={`radial(circle at 0% 0%, ${statusGlow(dot)}, transparent 55%)`}
      pointerEvents="none"
      aria-hidden
    />
  )
}
