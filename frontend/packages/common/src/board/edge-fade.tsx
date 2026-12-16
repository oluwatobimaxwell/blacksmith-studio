import { Box } from '@chakra-ui/react'

interface EdgeFadeProps {
  side: 'left' | 'right'
  show: boolean
  /** How much of the track's foot to leave alone. The board keeps its
   *  own padding under the lanes and does not want it faded; a plain
   *  track has nothing down there, so the fade should reach the
   *  bottom or it leaves a sharp strip under the last card. */
  bottom?: string
}

/**
 * A soft edge on whichever side has more behind it. Content running
 * under a fade reads as continuing; content stopping at a hard edge
 * reads as finished.
 *
 * `pointer-events: none` is load-bearing — the fade sits over the
 * track, and without it would swallow a card dropped or clicked near
 * the edge.
 *
 * Shared rather than owned by the board: the project home's catalogue
 * rails have the same problem for the same reason. The app hides
 * native scrollbars globally, so anything wider than its column has to
 * say so itself, and a soft edge is how it says it.
 */
export function EdgeFade({ side, show, bottom = '0' }: EdgeFadeProps) {
  return (
    <Box
      position="absolute"
      top={0}
      bottom={bottom}
      {...(side === 'left' ? { left: 0 } : { right: 0 })}
      w="48px"
      pointerEvents="none"
      opacity={show ? 1 : 0}
      transition="opacity 0.18s ease"
      bgGradient={
        side === 'left' ? 'linear(to-r, surface.canvas, transparent)' : 'linear(to-l, surface.canvas, transparent)'
      }
      aria-hidden
    />
  )
}
