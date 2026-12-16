import { useMemo } from 'react'
import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

/**
 * Fall, drift, and turn — one keyframe per axis so pieces can share
 * the timeline without moving in lockstep. `translate3d` keeps each
 * piece on its own compositor layer; sixty elements animating `top`
 * would land on the main thread and stutter the page they are meant
 * to be celebrating.
 */
const fall = keyframes`
  0%   { transform: translate3d(0, -12vh, 0) rotate(0deg); opacity: 0; }
  8%   { opacity: 1; }
  75%  { opacity: 1; }
  100% { transform: translate3d(var(--drift), 105vh, 0) rotate(var(--spin));
         opacity: 0; }
`

/**
 * Near-monochrome, with the two colours the palette actually has.
 *
 * The brand ramp is a greyscale run to near-black, so "confetti in
 * brand colours" would be grey paper falling on a dark screen. The
 * kit's only real hues are its status colours, and two of them —
 * green and amber — read as celebratory without turning a restrained
 * surface into a party supply catalogue. White carries the rest.
 */
const PIECE_COLORS = ['#ffffff', '#10a37f', '#d97706', '#ffffff', '#8e8ea0']

interface Piece {
  left: number
  drift: number
  spin: number
  delay: number
  duration: number
  size: number
  color: string
  isRound: boolean
}

export interface ConfettiProps {
  /** How many pieces to drop. Kept low on purpose — this is a
   *  welcome, not a stadium. */
  count?: number
  /** Seconds the whole run takes, longest piece included. */
  duration?: number
}

/**
 * A single celebratory drop, fired once when this mounts.
 *
 * Deliberately sparse and short. The screens this lands on are quiet,
 * dark and text-led; a dense burst would read as a different product
 * arriving for three seconds. Sixty small pieces falling once says
 * "something good just happened" and then gets out of the way.
 *
 * Renders nothing under `prefers-reduced-motion` — falling debris is
 * exactly the class of motion that setting exists to refuse, and
 * there is no content here to preserve.
 *
 * Purely decorative: `aria-hidden` and `pointer-events: none`, so it
 * never intercepts a click meant for the page underneath.
 */
export function Confetti({ count = 60, duration = 4 }: ConfettiProps) {
  // Seeded once. Re-rolling on every render would make each piece
  // jump to a new column mid-fall.
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: count }, () => ({
        left: Math.random() * 100,
        drift: (Math.random() - 0.5) * 240,
        spin: 180 + Math.random() * 540,
        delay: Math.random() * 1.2,
        duration: duration * (0.65 + Math.random() * 0.35),
        size: 5 + Math.random() * 5,
        color: PIECE_COLORS[Math.floor(Math.random() * PIECE_COLORS.length)] as string,
        isRound: Math.random() > 0.7,
      })),
    [count, duration],
  )

  return (
    <Box
      aria-hidden
      position="fixed"
      inset={0}
      overflow="hidden"
      pointerEvents="none"
      zIndex="popover"
      sx={{
        '@media (prefers-reduced-motion: reduce)': { display: 'none' },
      }}
    >
      {pieces.map((piece, i) => (
        <Box
          key={i}
          position="absolute"
          top={0}
          left={`${piece.left}%`}
          w={`${piece.size}px`}
          h={`${piece.isRound ? piece.size : piece.size * 1.8}px`}
          bg={piece.color}
          borderRadius={piece.isRound ? 'full' : '1px'}
          opacity={0}
          sx={{
            '--drift': `${piece.drift}px`,
            '--spin': `${piece.spin}deg`,
          }}
          animation={`${fall} ${piece.duration}s cubic-bezier(0.2, 0.6, 0.4, 1)` + ` ${piece.delay}s forwards`}
        />
      ))}
    </Box>
  )
}
