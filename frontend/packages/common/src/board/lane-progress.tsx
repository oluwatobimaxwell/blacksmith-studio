import { Box } from '@chakra-ui/react'
import { THUMB_PERCENT, useScrollProgress } from '../hooks/use-scroll-progress'

interface LaneProgressProps {
  /** The scrolling track. The same ref the scroller attaches — this
   *  reads it, never writes to it. */
  trackRef: React.RefObject<HTMLElement | null>
}

/**
 * Where you are along the board, as a hairline at the end of the
 * toolbar row.
 *
 * The buttons say a direction exists; this says how far through it you
 * are, which is the one thing five equal-looking columns cannot tell
 * you on their own. It stands in for the scrollbar the app hides
 * globally (`ui-kit/theme/styles.ts`).
 *
 * Indicative, not interactive: `aria-hidden` because the caption
 * beside it already names the columns out of view in words, which is
 * the better version of this information for a screen reader. The
 * buttons remain the control.
 */
export function LaneProgress({ trackRef }: LaneProgressProps) {
  const thumbRef = useScrollProgress(trackRef)

  return (
    <Box
      h="2px"
      w="48px"
      bg="border.subtle"
      borderRadius="full"
      overflow="hidden"
      flexShrink={0}
      ml="auto"
      // Below `sm` the caption alone fills the row; a 48px rail beside
      // it would wrap onto its own line to say very little.
      display={{ base: 'none', sm: 'block' }}
      aria-hidden
    >
      <Box
        ref={thumbRef}
        h="full"
        w={`${THUMB_PERCENT}%`}
        bg="ink.faint"
        borderRadius="full"
        transition="transform 0.2s ease-out"
      />
    </Box>
  )
}
