import { Box, type BoxProps } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { ringHalo, ringHaloOnDark } from '../../theme/gradients'

/**
 * The halo, as a ring that grows and fades.
 *
 * `transform` and `opacity` rather than an animated `box-shadow`. Both
 * are composited, so the browser hands the ring to the GPU and never
 * repaints; a `box-shadow` whose spread changes has to be redrawn on
 * every frame. That did not matter while this was scoped to a couple
 * of surfaces, and it does now — the outer rail's dot is mounted on
 * every page in the app for as long as a challenge is running.
 */
const halo = keyframes`
  0%   { transform: scale(1);   opacity: 1; }
  70%  { transform: scale(3.4); opacity: 0; }
  100% { transform: scale(3.4); opacity: 0; }
`

/** `working`: the app's one mark for work happening right now, green and
 *  pulsing wherever it is used. `pending`: waiting its turn, amber and
 *  pulsing. */
export type LiveDotIntent = 'primary' | 'working' | 'pending' | 'success' | 'warning' | 'danger'

const intentColor: Record<LiveDotIntent, string> = {
  primary: 'brand',
  working: 'success',
  pending: 'warning',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

export interface LiveDotProps extends Omit<BoxProps, 'as'> {
  intent?: LiveDotIntent
  size?: 'sm' | 'md'
  pulse?: boolean
  /** For a surface that is dark in both colour modes — the outer rail,
   *  an overlay. The halo is drawn in ink by default, and a black ring
   *  expanding over a near-black rail is an animation nobody sees. */
  onDark?: boolean
}

const DIM = { sm: '5px', md: '6px' } as const

/** The ink dot keeps its ink ring. A coloured dot rings in its own colour,
 *  so the colour that says what it is also says that it is live. */
function haloOf(intent: LiveDotIntent, onDark: boolean): string {
  if (intent !== 'primary') return intentColor[intent]
  return onDark ? ringHaloOnDark : ringHalo
}

export function LiveDot({ intent = 'primary', size = 'md', pulse, onDark = false, ...rest }: LiveDotProps) {
  const dim = DIM[size]
  const shouldPulse = pulse ?? (intent === 'primary' || intent === 'working' || intent === 'pending')

  return (
    <Box
      as="span"
      // The ring is a pseudo-element so the dot itself never moves —
      // scaling the dot would scale the colour that identifies it.
      position="relative"
      display="inline-block"
      flexShrink={0}
      w={dim}
      h={dim}
      borderRadius="full"
      bg={intentColor[intent]}
      sx={
        shouldPulse
          ? {
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                background: haloOf(intent, onDark),
                animation: `${halo} 2s ease-out infinite`,
                pointerEvents: 'none',
              },
              '@media (prefers-reduced-motion: reduce)': {
                '&::after': { animation: 'none', opacity: 0 },
              },
            }
          : undefined
      }
      {...rest}
    />
  )
}
