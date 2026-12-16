import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

const SIDE = { xs: 10, sm: 12, md: 16 } as const

/** A cube lit as the light comes round to it, then fading as it moves on. */
const glow = keyframes`
  0%   { opacity: 1;    transform: scale(1); }
  35%  { opacity: 0.35; transform: scale(0.82); }
  100% { opacity: 0.15; transform: scale(0.82); }
`

/** The four cubes, in the order the light goes round them: top left, top right, bottom right, bottom left. */
const ROUND = [
  { top: 0, left: 0 },
  { top: 0, left: 1 },
  { top: 1, left: 1 },
  { top: 1, left: 0 },
] as const
const LAP_MS = 1200

export interface OrbitLoaderProps {
  size?: keyof typeof SIDE
  /** What is going on, for a reader who cannot see it. */
  label?: string
  /** The cubes' colour: the brand green, or what reads on the surface it sits on. */
  color?: string
}

/** Work under way: four small cubes in a square, lit one after another round it, each fading as the light moves on.
 *  Still where motion is reduced. */
export function OrbitLoader({ size = 'sm', label = 'Working', color = 'brand' }: OrbitLoaderProps) {
  const side = SIDE[size]
  const gap = Math.max(1, Math.round(side / 6))
  const cube = (side - gap) / 2
  return (
    <Box role="img" aria-label={label} position="relative" w={`${side}px`} h={`${side}px`} flexShrink={0}>
      {ROUND.map((at, index) => (
        <Box
          key={index}
          position="absolute"
          top={`${at.top * (cube + gap)}px`}
          left={`${at.left * (cube + gap)}px`}
          w={`${cube}px`}
          h={`${cube}px`}
          borderRadius="1.5px"
          bg={color}
          opacity={0.15}
          animation={`${glow} ${LAP_MS}ms ease-out infinite`}
          sx={{
            animationDelay: `${(index * LAP_MS) / ROUND.length - LAP_MS}ms`,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: index === 0 ? 1 : 0.35 },
          }}
        />
      ))}
    </Box>
  )
}
