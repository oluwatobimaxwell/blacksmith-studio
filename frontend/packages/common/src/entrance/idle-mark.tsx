import { keyframes } from '@emotion/react'
import { Box, Flex } from '@chakra-ui/react'

/** Slow enough to read as breathing rather than as loading. A spinner
 *  says "wait"; this says "ready when you are". */
const BREATHE = keyframes({
  '0%, 100%': { opacity: 0.18 },
  '50%': { opacity: 0.85 },
})

/** Off-grid on purpose: five dots on a even 3×3 lattice read as a
 *  loading spinner mid-rotation. */
const DOTS = [
  { x: 0, y: 0, delay: '0s' },
  { x: 2, y: 0, delay: '0.4s' },
  { x: 1, y: 1, delay: '0.8s' },
  { x: 0, y: 2, delay: '1.2s' },
  { x: 2, y: 2, delay: '1.6s' },
]

/**
 * The quiet mark that holds the middle of the start screen.
 *
 * The screen has three short blocks at the top and its controls at the
 * foot, which on a full-height surface leaves a large empty middle.
 * Filling it with more copy would be padding the page; leaving it bare
 * made the two halves look like they had come apart.
 *
 * A mark that idles instead. It carries no information, which is the
 * point — it occupies the space calmly and does not ask to be read.
 *
 * Stops entirely under `prefers-reduced-motion`. Ambient motion with
 * nothing to communicate is the first thing that should go.
 */
export function IdleMark() {
  return (
    <Flex
      position="relative"
      w="34px"
      h="34px"
      aria-hidden
      sx={{ '@media (prefers-reduced-motion: reduce)': { '& > *': { animation: 'none' } } }}
    >
      {DOTS.map((dot) => (
        <Box
          key={`${dot.x}-${dot.y}`}
          position="absolute"
          left={`${dot.x * 14}px`}
          top={`${dot.y * 14}px`}
          w="6px"
          h="6px"
          borderRadius="full"
          bg="ink.faint"
          opacity={0.18}
          animation={`${BREATHE} 3.2s ease-in-out infinite`}
          sx={{ animationDelay: dot.delay }}
        />
      ))}
    </Flex>
  )
}
